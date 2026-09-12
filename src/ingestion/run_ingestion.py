"""
Runner script to execute batch ingestion across all papers in data/raw/papers/.
Outputs the canonical structured corpus into data/processed/documents.jsonl.
"""

import logging
import sys
from pathlib import Path

# Force UTF-8 stdout
sys.stdout.reconfigure(encoding="utf-8")

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from src.ingestion.parser import batch_parse_corpus

logging.basicConfig(
    level=logging.INFO,
    format="[%(asctime)s] [%(levelname)s] %(message)s",
    datefmt="%H:%M:%S",
)

PAPERS_DIR = PROJECT_ROOT / "data" / "raw" / "papers"
METADATA_DIR = PROJECT_ROOT / "data" / "raw" / "metadata"
OUTPUT_JSONL = PROJECT_ROOT / "data" / "processed" / "documents.jsonl"

if __name__ == "__main__":
    docs = batch_parse_corpus(PAPERS_DIR, METADATA_DIR, OUTPUT_JSONL)
    print("=" * 65)
    print(f"Ingestion Finished: {len(docs)} papers parsed into {OUTPUT_JSONL}")
    total_sections = sum(len(d.sections) for d in docs)
    total_chars = sum(d.total_characters for d in docs)
    print(f"Total Sections Extracted:   {total_sections}")
    print(f"Total Characters Extracted: {total_chars:,}")
    print("=" * 65)
