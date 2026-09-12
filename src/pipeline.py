"""
End-to-End Scientific RAG Pipeline Orchestrator.
Connects Retrieval (Dense, Sparse BM25, or Hybrid) to Generation (Model-Independent Local LLM).
"""

import logging
import re
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import List, Dict, Any, Optional, Literal

from src.retrieval.dense import DenseRetriever
from src.retrieval.sparse import BM25Retriever
from src.retrieval.hybrid import HybridRetriever
from src.retrieval.reranker import CrossEncoderReranker
from src.generation.ollama_client import OllamaClient, DEFAULT_MODEL
from src.generation.prompt_templates import (
    SCIENTIFIC_RAG_SYSTEM_PROMPT,
    build_scientific_rag_prompt,
)

logger = logging.getLogger("rag_pipeline")

DEFAULT_DENSE_INDEX = Path("data/indices/section_dense")
DEFAULT_SPARSE_INDEX = Path("data/indices/section_sparse")


@dataclass
class Citation:
    """Represents a citation referenced in the generated answer."""
    passage_id: int
    paper_id: str
    section_title: str
    page: Optional[int]
    score: float


@dataclass
class RAGResult:
    """Full structured container for end-to-end RAG response."""
    query: str
    answer: str
    model: str
    retrieval_mode: str
    retrieved_chunks: List[Dict[str, Any]]
    citations: List[Citation]
    retrieval_time_ms: float
    generation_time_ms: float
    total_time_ms: float
    tokens_generated: Optional[int] = None
    prompt_tokens: Optional[int] = None


class ScientificRAGPipeline:
    """
    Orchestrates Query -> [Dense / Sparse / Hybrid] Retrieval (+ Reranking) -> Prompt Formatting -> Local LLM.
    """

    def __init__(
        self,
        dense_index_prefix: Path = DEFAULT_DENSE_INDEX,
        sparse_index_prefix: Optional[Path] = DEFAULT_SPARSE_INDEX,
        llm_client: Optional[OllamaClient] = None,
        default_model: str = DEFAULT_MODEL,
        enable_reranker: bool = False,
    ):
        self.dense_index_prefix = Path(dense_index_prefix)
        self.sparse_index_prefix = Path(sparse_index_prefix) if sparse_index_prefix else None
        self.default_model = default_model

        logger.info(f"Initializing DenseRetriever from {self.dense_index_prefix}...")
        self.dense_retriever = DenseRetriever(index_prefix=self.dense_index_prefix)

        self.sparse_retriever: Optional[BM25Retriever] = None
        self.hybrid_retriever: Optional[HybridRetriever] = None

        if self.sparse_index_prefix and (self.sparse_index_prefix.parent / f"{self.sparse_index_prefix.name}_bm25.pkl").exists():
            logger.info(f"Initializing BM25Retriever from {self.sparse_index_prefix}...")
            self.sparse_retriever = BM25Retriever(index_prefix=self.sparse_index_prefix)
            self.hybrid_retriever = HybridRetriever(
                dense_index_prefix=self.dense_index_prefix,
                sparse_index_prefix=self.sparse_index_prefix,
            )

        self.reranker: Optional[CrossEncoderReranker] = None
        if enable_reranker:
            self.reranker = CrossEncoderReranker()

        self.llm = llm_client or OllamaClient(default_model=default_model)

    def list_available_models(self) -> List[str]:
        """Returns all models installed on the local Ollama instance."""
        return self.llm.list_models()

    def _extract_citations(
        self, answer: str, chunks: List[Dict[str, Any]]
    ) -> List[Citation]:
        """
        Parses bracketed citations like '[1]', '[2]' from generated text and
        links them back to the retrieved chunk metadata.
        """
        raw_matches = re.findall(r"\[(\d+)\]", answer)
        cited_indices = sorted(list(set(int(m) for m in raw_matches)))

        citations = []
        for idx in cited_indices:
            if 1 <= idx <= len(chunks):
                chunk = chunks[idx - 1]
                meta = chunk.get("metadata", {})
                citations.append(
                    Citation(
                        passage_id=idx,
                        paper_id=chunk.get("paper_id", meta.get("paper_id", "Unknown")),
                        section_title=chunk.get("section_title", meta.get("section_title", "General")),
                        page=meta.get("page_number", meta.get("page", None)),
                        score=chunk.get("score", 0.0),
                    )
                )
        return citations

    def query(
        self,
        question: str,
        top_k: int = 5,
        mode: Literal["dense", "sparse", "hybrid"] = "hybrid",
        fusion: Literal["rrf", "weighted"] = "rrf",
        alpha: float = 0.6,
        rerank: bool = False,
        model: Optional[str] = None,
        temperature: float = 0.1,
        max_tokens: int = 2048,
        num_ctx: int = 65536,
    ) -> RAGResult:
        """
        Executes end-to-end scientific RAG workflow.
        
        Args:
            question: The research question to answer.
            top_k: Number of relevant passages to retrieve.
            mode: Retrieval strategy ('dense', 'sparse', or 'hybrid').
            fusion: If hybrid, fusion method ('rrf' or 'weighted').
            alpha: Weight for dense score if fusion is 'weighted'.
            rerank: Whether to apply cross-encoder reranking over retrieved candidate pool.
            model: Optional model identifier (overrides default).
            temperature: Sampling temperature for LLM.
            max_tokens: Maximum tokens in generated completion.
            num_ctx: Context window size for Ollama runner.
        """
        total_start = time.perf_counter()

        # Step 1: Retrieval
        retrieval_start = time.perf_counter()
        pool_size = max(top_k * 4, 20) if rerank else top_k

        if mode == "sparse":
            if not self.sparse_retriever:
                raise RuntimeError("Sparse index not loaded. Build BM25 index first.")
            retrieved_chunks = self.sparse_retriever.retrieve(question, top_k=pool_size)
        elif mode == "hybrid":
            if not self.hybrid_retriever:
                logger.warning("Hybrid retriever not available. Falling back to dense retrieval.")
                retrieved_chunks = self.dense_retriever.retrieve(question, top_k=pool_size)
                mode = "dense (fallback)"
            else:
                retrieved_chunks = self.hybrid_retriever.retrieve(
                    question, top_k=pool_size, fusion=fusion, alpha=alpha
                )
        else:  # mode == "dense"
            retrieved_chunks = self.dense_retriever.retrieve(question, top_k=pool_size)

        if rerank:
            if not self.reranker:
                self.reranker = CrossEncoderReranker()
            retrieved_chunks = self.reranker.rerank(question, retrieved_chunks, top_k=top_k)
            mode = f"{mode}+rerank"

        retrieval_time_ms = (time.perf_counter() - retrieval_start) * 1000.0

        # Step 2: Build evidence-grounded prompt
        prompt = build_scientific_rag_prompt(question, retrieved_chunks)

        # Step 3: Generation
        target_model = model or self.default_model
        llm_response = self.llm.generate(
            prompt=prompt,
            system=SCIENTIFIC_RAG_SYSTEM_PROMPT,
            model=target_model,
            temperature=temperature,
            max_tokens=max_tokens,
            num_ctx=num_ctx,
        )

        # Step 4: Parse Citations
        citations = self._extract_citations(llm_response.content, retrieved_chunks)

        total_time_ms = (time.perf_counter() - total_start) * 1000.0

        return RAGResult(
            query=question,
            answer=llm_response.content,
            model=llm_response.model,
            retrieval_mode=mode,
            retrieved_chunks=retrieved_chunks,
            citations=citations,
            retrieval_time_ms=retrieval_time_ms,
            generation_time_ms=llm_response.total_duration_ms,
            total_time_ms=total_time_ms,
            tokens_generated=llm_response.eval_count,
            prompt_tokens=llm_response.prompt_eval_count,
        )
