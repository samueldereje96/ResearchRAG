"""
Sparse Lexical Retriever using BM25 Okapi and Regex Tokenization.
Complements dense semantic embeddings with exact keyword and acronym matching.
"""

import json
import logging
import pickle
import re
from pathlib import Path
from typing import List, Dict, Any, Tuple

from rank_bm25 import BM25Okapi

logger = logging.getLogger("sparse_retrieval")

# Fast alphanumeric tokenizer that captures technical terms, acronyms, and numbers
TOKEN_PATTERN = re.compile(r"[A-Za-z0-9]+(?:[-_][A-Za-z0-9]+)*")


def tokenize_text(text: str) -> List[str]:
    """Extracts lowercased alphanumeric tokens including hyphenated terms."""
    return [t.lower() for t in TOKEN_PATTERN.findall(text)]


class BM25Indexer:
    """
    Builds and persists a BM25Okapi inverted index over text chunks.
    """

    def __init__(self, k1: float = 1.5, b: float = 0.75):
        self.k1 = k1
        self.b = b

    def build_index(
        self,
        chunks: List[Dict[str, Any]],
        output_prefix: Path,
    ) -> Tuple[BM25Okapi, List[Dict[str, Any]]]:
        """
        Tokenizes chunks, constructs the BM25 index, and saves:
        - {output_prefix}_bm25.pkl (Serialized BM25Okapi model)
        - {output_prefix}_metadata.jsonl (Companion chunk metadata)
        """
        output_prefix.parent.mkdir(parents=True, exist_ok=True)
        logger.info(f"Tokenizing {len(chunks)} chunks for BM25 indexing...")

        tokenized_corpus = [tokenize_text(c["text"]) for c in chunks]
        bm25 = BM25Okapi(tokenized_corpus, k1=self.k1, b=self.b)

        pkl_path = output_prefix.parent / f"{output_prefix.name}_bm25.pkl"
        with open(pkl_path, "wb") as f:
            pickle.dump(bm25, f)

        meta_path = output_prefix.parent / f"{output_prefix.name}_metadata.jsonl"
        with open(meta_path, "w", encoding="utf-8") as f:
            for c in chunks:
                f.write(json.dumps(c, ensure_ascii=False) + "\n")

        logger.info(f"Saved BM25 index to {pkl_path} and {meta_path}")
        return bm25, chunks


class BM25Retriever:
    """
    Loads precomputed BM25 indices and executes keyword scoring.
    """

    def __init__(self, index_prefix: Path):
        self.index_prefix = Path(index_prefix)
        pkl_path = self.index_prefix.parent / f"{self.index_prefix.name}_bm25.pkl"
        meta_path = self.index_prefix.parent / f"{self.index_prefix.name}_metadata.jsonl"

        if not pkl_path.exists() or not meta_path.exists():
            raise FileNotFoundError(
                f"BM25 index files not found at {pkl_path} or {meta_path}. Build index first."
            )

        with open(pkl_path, "rb") as f:
            self.bm25: BM25Okapi = pickle.load(f)

        self.chunks: List[Dict[str, Any]] = []
        with open(meta_path, "r", encoding="utf-8") as f:
            for line in f:
                if line.strip():
                    self.chunks.append(json.loads(line))

        if len(self.chunks) != self.bm25.corpus_size:
            raise ValueError(
                f"Mismatch: BM25 corpus size ({self.bm25.corpus_size}) != metadata count ({len(self.chunks)})"
            )

        logger.info(f"Loaded BM25Retriever with {len(self.chunks)} chunks from {index_prefix.name}")

    def retrieve(self, query: str, top_k: int = 5) -> List[Dict[str, Any]]:
        """
        Tokenizes query, calculates BM25 scores across the corpus,
        and returns the top_k chunks sorted by score descending.
        """
        tokenized_query = tokenize_text(query)
        if not tokenized_query:
            return []

        scores = self.bm25.get_scores(tokenized_query)

        # Sort indices descending by BM25 score
        top_k = min(top_k, len(self.chunks))
        top_indices = sorted(range(len(scores)), key=lambda i: scores[i], reverse=True)[:top_k]

        results = []
        for idx in top_indices:
            score = float(scores[idx])
            # Only include if score > 0 (at least one token matched)
            if score <= 0.0:
                continue
            chunk_data = dict(self.chunks[idx])
            chunk_data["score"] = score
            chunk_data["retrieval_type"] = "sparse_bm25"
            results.append(chunk_data)

        return results
