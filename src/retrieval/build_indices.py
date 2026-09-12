"""
Builds dense vector indices for both chunking strategies:
1. data/indices/fixed_dense (Baseline)
2. data/indices/section_dense (Context-Aware)
"""

import json
import logging
import sys
import time
from pathlib import Path

# Force UTF-8 on Windows
sys.stdout.reconfigure(encoding="utf-8")

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from src.retrieval.dense import DenseIndexer

logging.basicConfig(
    level=logging.INFO,
    format="[%(asctime)s] [%(levelname)s] %(message)s",
    datefmt="%H:%M:%S",
)
logger = logging.getLogger("build_indices")

CHUNKS_DIR = PROJECT_ROOT / "data" / "chunks"
INDICES_DIR = PROJECT_ROOT / "data" / "indices"


def load_chunks(file_path: Path):
    chunks = []
    with open(file_path, "r", encoding="utf-8") as f:
        for line in f:
            if line.strip():
                chunks.append(json.loads(line))
    return chunks


if __name__ == "__main__":
    INDICES_DIR.mkdir(parents=True, exist_ok=True)
    indexer = DenseIndexer(model_name="BAAI/bge-small-en-v1.5")

    # 1. Index Fixed-Size Chunks
    fixed_path = CHUNKS_DIR / "fixed_size_chunks.jsonl"
    if fixed_path.exists():
        logger.info(f"Loading fixed chunks from {fixed_path}...")
        fixed_chunks = load_chunks(fixed_path)
        t0 = time.time()
        indexer.build_index(fixed_chunks, INDICES_DIR / "fixed_dense", batch_size=64)
        logger.info(f"Fixed chunks indexed in {time.time() - t0:.2f}s")
    else:
        logger.warning(f"{fixed_path} not found.")

    # 2. Index Section-Aware Chunks
    section_path = CHUNKS_DIR / "section_aware_chunks.jsonl"
    if section_path.exists():
        logger.info(f"\nLoading section-aware chunks from {section_path}...")
        section_chunks = load_chunks(section_path)
        t0 = time.time()
        indexer.build_index(section_chunks, INDICES_DIR / "section_dense", batch_size=64)
        logger.info(f"Section-aware chunks indexed in {time.time() - t0:.2f}s")
    else:
        logger.warning(f"{section_path} not found.")

    logger.info("All dense indices successfully constructed.")
