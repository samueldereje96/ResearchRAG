"""
Validation test for Sparse BM25 Indexing and Hybrid Retrieval Fusion (Dense + Lexical).
Demonstrates how exact acronym/entity queries benefit from hybrid fusion.
"""

import json
import sys
from pathlib import Path

# Add project root to sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from src.retrieval.sparse import BM25Indexer, BM25Retriever
from src.retrieval.dense import DenseRetriever
from src.retrieval.hybrid import HybridRetriever
from src.pipeline import ScientificRAGPipeline


def test_build_bm25_index():
    print("\n--- 1. Building BM25 Index on Section-Aware Chunks ---")
    chunks_path = Path("data/chunks/section_aware_chunks.jsonl")
    output_prefix = Path("data/indices/section_sparse")

    chunks = []
    with open(chunks_path, "r", encoding="utf-8") as f:
        for line in f:
            if line.strip():
                chunks.append(json.loads(line))

    print(f"Loaded {len(chunks)} chunks from {chunks_path}")
    indexer = BM25Indexer(k1=1.5, b=0.75)
    bm25, _ = indexer.build_index(chunks, output_prefix=output_prefix)
    print(f"[PASS] BM25 Index successfully built and saved to {output_prefix}_bm25.pkl")


def test_hybrid_comparison():
    print("\n--- 2. Comparing Dense vs Sparse vs Hybrid Retrieval ---")
    dense_prefix = Path("data/indices/section_dense")
    sparse_prefix = Path("data/indices/section_sparse")

    dense_retriever = DenseRetriever(index_prefix=dense_prefix)
    sparse_retriever = BM25Retriever(index_prefix=sparse_prefix)
    hybrid_retriever = HybridRetriever(
        dense_index_prefix=dense_prefix,
        sparse_index_prefix=sparse_prefix,
    )

    query = "Coswara dataset respiratory sound modalities and COVID-19 diagnosis"
    print(f"Test Query: '{query}'\n")

    # 1. Dense results
    dense_hits = dense_retriever.retrieve(query, top_k=3)
    print("Top Dense Hits (Cosine Similarity):")
    for i, h in enumerate(dense_hits, 1):
        print(f"  [{i}] Score: {h['score']:.4f} | Paper: {h.get('paper_id')} | Section: {h.get('section_title')}")

    # 2. Sparse results
    sparse_hits = sparse_retriever.retrieve(query, top_k=3)
    print("\nTop Sparse BM25 Hits (Okapi Score):")
    for i, h in enumerate(sparse_hits, 1):
        print(f"  [{i}] Score: {h['score']:.4f} | Paper: {h.get('paper_id')} | Section: {h.get('section_title')}")

    # 3. Hybrid RRF results
    hybrid_hits = hybrid_retriever.retrieve(query, top_k=3, fusion="rrf")
    print("\nTop Hybrid Hits (RRF Score):")
    for i, h in enumerate(hybrid_hits, 1):
        print(f"  [{i}] RRF Score: {h['score']:.4f} | Paper: {h.get('paper_id')} | Section: {h.get('section_title')}")

    assert len(hybrid_hits) == 3
    print("\n[PASS] Multi-retriever comparison completed successfully.")


def test_end_to_end_hybrid_pipeline():
    print("\n--- 3. Testing End-to-End Hybrid RAG Pipeline ---")
    pipeline = ScientificRAGPipeline(
        dense_index_prefix=Path("data/indices/section_dense"),
        sparse_index_prefix=Path("data/indices/section_sparse"),
        default_model="qwen2.5:3b",  # Use fast 3B model for quick verification
    )

    query = "What sound modalities and acoustic features does the Coswara project collect?"
    result = pipeline.query(
        question=query,
        top_k=3,
        mode="hybrid",
        fusion="rrf",
        model="qwen2.5:3b",
        temperature=0.1,
    )

    print(f"Retrieval Mode:     {result.retrieval_mode}")
    print(f"Retrieval Latency:  {result.retrieval_time_ms:.2f} ms")
    print(f"Generation Latency: {result.generation_time_ms:.2f} ms")
    print(f"Citations Extracted: {len(result.citations)}")
    print("\nGenerated Scientific Answer:")
    print("-" * 60)
    print(result.answer)
    print("-" * 60)

    for cit in result.citations:
        print(f"  [{cit.passage_id}] Paper: {cit.paper_id} | Section: {cit.section_title}")

    assert len(result.citations) > 0
    assert "Coswara" in result.answer or "cough" in result.answer.lower()
    print("\n[PASS] End-to-End Hybrid RAG pipeline verified.")


if __name__ == "__main__":
    test_build_bm25_index()
    test_hybrid_comparison()
    test_end_to_end_hybrid_pipeline()
