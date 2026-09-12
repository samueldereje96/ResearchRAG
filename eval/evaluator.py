"""
Quantitative Evaluation Framework for Scientific RAG Retrieval.
Evaluates Recall@K (K=1,3,5), MRR, and Latency across retrieval configurations.
"""

import json
import logging
import sys
import time
from pathlib import Path
from typing import List, Dict, Any, Tuple

# Add project root to sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from src.retrieval.dense import DenseRetriever
from src.retrieval.sparse import BM25Retriever
from src.retrieval.hybrid import HybridRetriever
from src.retrieval.reranker import CrossEncoderReranker

logger = logging.getLogger("evaluator")
logging.basicConfig(level=logging.WARNING)


def evaluate_retriever(
    name: str,
    retriever_fn,
    benchmark_data: List[Dict[str, Any]],
    top_k: int = 5,
) -> Dict[str, float]:
    """
    Evaluates a retriever function against benchmark questions.
    Computes Recall@1, Recall@3, Recall@5, MRR, and mean latency.
    """
    recalls_1 = []
    recalls_3 = []
    recalls_5 = []
    reciprocal_ranks = []
    latencies = []

    for item in benchmark_data:
        query = item["question"]
        targets = set(item["target_papers"])

        start_time = time.perf_counter()
        results = retriever_fn(query, top_k)
        elapsed_ms = (time.perf_counter() - start_time) * 1000.0
        latencies.append(elapsed_ms)

        retrieved_papers = [
            r.get("paper_id", r.get("metadata", {}).get("paper_id", ""))
            for r in results
        ]

        # Recall@1
        recalls_1.append(1.0 if any(p in targets for p in retrieved_papers[:1]) else 0.0)

        # Recall@3
        recalls_3.append(1.0 if any(p in targets for p in retrieved_papers[:3]) else 0.0)

        # Recall@5
        recalls_5.append(1.0 if any(p in targets for p in retrieved_papers[:5]) else 0.0)

        # Reciprocal Rank (RR)
        rr = 0.0
        for rank, p in enumerate(retrieved_papers, 1):
            if p in targets:
                rr = 1.0 / rank
                break
        reciprocal_ranks.append(rr)

    return {
        "pipeline": name,
        "recall@1": sum(recalls_1) / len(recalls_1),
        "recall@3": sum(recalls_3) / len(recalls_3),
        "recall@5": sum(recalls_5) / len(recalls_5),
        "mrr": sum(reciprocal_ranks) / len(reciprocal_ranks),
        "mean_latency_ms": sum(latencies) / len(latencies),
    }


def run_full_benchmark():
    benchmark_path = Path("eval/benchmark.json")
    with open(benchmark_path, "r", encoding="utf-8") as f:
        benchmark_data = json.load(f)

    print(f"\n=======================================================")
    print(f"   Scientific RAG Retrieval Benchmark ({len(benchmark_data)} Questions)")
    print(f"=======================================================\n")

    # 1. Fixed-Size + Dense (Baseline)
    print("Evaluating: 1. Fixed-Size + Dense...")
    fixed_dense = DenseRetriever(index_prefix=Path("data/indices/fixed_dense"))
    res_fixed_dense = evaluate_retriever(
        "Fixed-Size + Dense",
        lambda q, k: fixed_dense.retrieve(q, top_k=k),
        benchmark_data,
    )

    # 2. Section-Aware + Dense
    print("Evaluating: 2. Section-Aware + Dense...")
    section_dense = DenseRetriever(index_prefix=Path("data/indices/section_dense"))
    res_section_dense = evaluate_retriever(
        "Section-Aware + Dense",
        lambda q, k: section_dense.retrieve(q, top_k=k),
        benchmark_data,
    )

    # 3. Section-Aware + BM25 Sparse
    print("Evaluating: 3. Section-Aware + BM25 Sparse...")
    section_sparse = BM25Retriever(index_prefix=Path("data/indices/section_sparse"))
    res_section_sparse = evaluate_retriever(
        "Section-Aware + BM25",
        lambda q, k: section_sparse.retrieve(q, top_k=k),
        benchmark_data,
    )

    # 4. Section-Aware + Hybrid (RRF)
    print("Evaluating: 4. Section-Aware + Hybrid (RRF)...")
    hybrid = HybridRetriever(
        dense_index_prefix=Path("data/indices/section_dense"),
        sparse_index_prefix=Path("data/indices/section_sparse"),
    )
    res_hybrid = evaluate_retriever(
        "Section-Aware + Hybrid (RRF)",
        lambda q, k: hybrid.retrieve(q, top_k=k, fusion="rrf"),
        benchmark_data,
    )

    # 5. Section-Aware + Hybrid + Cross-Encoder Reranking
    print("Evaluating: 5. Section-Aware + Hybrid + Cross-Encoder Reranking...")
    reranker = CrossEncoderReranker()
    res_reranked = evaluate_retriever(
        "Section-Aware + Hybrid + Reranker",
        lambda q, k: hybrid.retrieve(q, top_k=k, fusion="rrf", candidate_pool=20, reranker=reranker),
        benchmark_data,
    )

    all_results = [
        res_fixed_dense,
        res_section_dense,
        res_section_sparse,
        res_hybrid,
        res_reranked,
    ]

    print("\n" + "=" * 85)
    print(f"{'Pipeline Strategy':<35} | {'R@1':<7} | {'R@3':<7} | {'R@5':<7} | {'MRR':<7} | {'Latency':<9}")
    print("-" * 85)
    for r in all_results:
        print(
            f"{r['pipeline']:<35} | {r['recall@1']:<7.3f} | {r['recall@3']:<7.3f} | "
            f"{r['recall@5']:<7.3f} | {r['mrr']:<7.3f} | {r['mean_latency_ms']:<6.1f} ms"
        )
    print("=" * 85 + "\n")

    # Save results to json for reporting
    out_file = Path("eval/benchmark_results.json")
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(all_results, f, indent=2)
    print(f"Results saved to {out_file}")


if __name__ == "__main__":
    run_full_benchmark()
