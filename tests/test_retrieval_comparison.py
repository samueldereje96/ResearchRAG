"""
Compare dense retrieval on Fixed-Size vs Section-Aware indices across test queries.
"""

import sys
import time
from pathlib import Path

# Force UTF-8 stdout
sys.stdout.reconfigure(encoding="utf-8")

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from src.retrieval.dense import DenseRetriever

FIXED_INDEX = PROJECT_ROOT / "data" / "indices" / "fixed_dense"
SECTION_INDEX = PROJECT_ROOT / "data" / "indices" / "section_dense"

TEST_QUERIES = [
    "What feature extraction techniques are commonly applied to cough audio recordings?",
    "What datasets exist for crowdsourced COVID-19 cough and breathing sound detection?",
    "How does the Audio Spectrogram Transformer (AST) divide spectrograms into patches?",
    "What are the characteristics of adventitious lung sounds such as wheezes and crackles?",
]


def run_comparison():
    print("Loading Fixed-Size Retriever...")
    fixed_retriever = DenseRetriever(FIXED_INDEX)

    print("Loading Section-Aware Retriever...")
    sec_retriever = DenseRetriever(SECTION_INDEX)

    print("\n" + "=" * 90)
    print("=== DENSE RETRIEVAL COMPARISON: FIXED-SIZE VS SECTION-AWARE ===")
    print("=" * 90)

    for q_idx, query in enumerate(TEST_QUERIES, 1):
        print(f"\n[QUERY {q_idx}]: \"{query}\"")
        print("-" * 90)

        # 1. Fixed-Size Retrieval
        t0 = time.time()
        fixed_hits = fixed_retriever.retrieve(query, top_k=2)
        fixed_time = (time.time() - t0) * 1000

        print(f">> STRATEGY 1: FIXED-SIZE BASELINE ({fixed_time:.2f}ms)")
        for rank, hit in enumerate(fixed_hits, 1):
            text_preview = hit["text"][:160].replace("\n", " ")
            print(f"   Rank #{rank} [Score: {hit['score']:.4f}] | Paper: {hit['paper_id']}")
            print(f"          Snippet: {text_preview}...\n")

        # 2. Section-Aware Retrieval
        t0 = time.time()
        sec_hits = sec_retriever.retrieve(query, top_k=2)
        sec_time = (time.time() - t0) * 1000

        print(f">> STRATEGY 2: SECTION-AWARE CONTEXT ({sec_time:.2f}ms)")
        for rank, hit in enumerate(sec_hits, 1):
            text_preview = hit["text"][:180].replace("\n", " ")
            print(f"   Rank #{rank} [Score: {hit['score']:.4f}] | Paper: {hit['paper_id']}")
            print(f"          Section: {hit.get('section_heading', 'N/A')}")
            print(f"          Snippet: {text_preview}...\n")
        print("=" * 90)


if __name__ == "__main__":
    run_comparison()
