"""
Runner script to generate and compare both chunking datasets:
1. data/chunks/fixed_size_chunks.jsonl (Naive Baseline)
2. data/chunks/section_aware_chunks.jsonl (Context & Section-Aware)
"""

import json
import sys
from pathlib import Path
from typing import List, Dict, Any

# Ensure UTF-8 stdout on Windows
sys.stdout.reconfigure(encoding="utf-8")

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from src.chunking.fixed_chunker import FixedSizeChunker
from src.chunking.section_chunker import SectionAwareChunker

DOCS_PATH = PROJECT_ROOT / "data" / "processed" / "documents.jsonl"
CHUNKS_DIR = PROJECT_ROOT / "data" / "chunks"
FIXED_OUTPUT = CHUNKS_DIR / "fixed_size_chunks.jsonl"
SECTION_OUTPUT = CHUNKS_DIR / "section_aware_chunks.jsonl"


def load_documents(path: Path) -> List[Dict[str, Any]]:
    docs = []
    with open(path, "r", encoding="utf-8") as f:
        for line in f:
            if line.strip():
                docs.append(json.loads(line))
    return docs


def save_chunks(chunks: list, output_path: Path):
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with open(output_path, "w", encoding="utf-8") as f:
        for c in chunks:
            f.write(c.model_dump_json() + "\n")


def print_stats(name: str, chunks: list):
    lens = [c.char_count for c in chunks]
    avg_len = sum(lens) / len(lens) if lens else 0
    min_len = min(lens) if lens else 0
    max_len = max(lens) if lens else 0
    print(f"| {name:<25} | {len(chunks):<12} | {avg_len:<14.1f} | {min_len:<10} | {max_len:<10} |")


if __name__ == "__main__":
    if not DOCS_PATH.exists():
        print(f"Error: {DOCS_PATH} not found. Run ingestion first.")
        sys.exit(1)

    print("Loading processed documents...")
    docs = load_documents(DOCS_PATH)
    print(f"Loaded {len(docs)} documents.")

    print("\nExecuting Fixed-Size Chunker (Baseline)...")
    fixed_chunker = FixedSizeChunker(chunk_size=600, overlap=60)
    fixed_chunks = fixed_chunker.chunk_corpus(docs)
    save_chunks(fixed_chunks, FIXED_OUTPUT)
    print(f"Saved {len(fixed_chunks)} chunks to {FIXED_OUTPUT}")

    print("\nExecuting Section-Aware Chunker (Optimized)...")
    section_chunker = SectionAwareChunker(target_chunk_size=700, min_chunk_size=150)
    section_chunks = section_chunker.chunk_corpus(docs)
    save_chunks(section_chunks, SECTION_OUTPUT)
    print(f"Saved {len(section_chunks)} chunks to {SECTION_OUTPUT}")

    print("\n" + "=" * 85)
    print("=== CHUNKING STRATEGY COMPARISON ===")
    print("=" * 85)
    print(f"| {'Strategy':<25} | {'Total Chunks':<12} | {'Avg Chars':<14} | {'Min Chars':<10} | {'Max Chars':<10} |")
    print("|" + "-" * 27 + "|" + "-" * 14 + "|" + "-" * 16 + "|" + "-" * 12 + "|" + "-" * 12 + "|")
    print_stats("Fixed-Size (Baseline)", fixed_chunks)
    print_stats("Section-Aware (Context)", section_chunks)
    print("=" * 85)

    # Show side-by-side comparison on a real chunk from ast_gong_2021
    print("\n=== SAMPLE CHUNK INSPECTION: AST MODEL ARCHITECTURE ===")
    print("\n[Strategy 1: Fixed-Size Baseline Chunk]")
    sample_fixed = next((c for c in fixed_chunks if "ast_gong_2021" in c.paper_id and "filterbank" in c.text.lower()), fixed_chunks[0])
    print(f"ID: {sample_fixed.chunk_id} | Length: {sample_fixed.char_count} chars")
    print("-" * 55)
    print(sample_fixed.text[:350] + "...")

    print("\n[Strategy 2: Section-Aware Context Chunk]")
    sample_sec = next((c for c in section_chunks if "ast_gong_2021" in c.paper_id and "filterbank" in c.text.lower()), section_chunks[0])
    print(f"ID: {sample_sec.chunk_id} | Length: {sample_sec.char_count} chars")
    print(f"Section Heading: {sample_sec.section_heading}")
    print("-" * 55)
    print(sample_sec.text[:350] + "...")
    print("=" * 85)
