"""
Paper Acquisition Engine.

Downloads full-text PDFs and saves structured metadata from a curated manifest.
Enforces scholarly API etiquette, rate-limiting, and binary PDF signature validation.
"""

import json
import logging
import sys
import time
from pathlib import Path
from typing import Dict, Any, List

import httpx

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="[%(asctime)s] [%(levelname)s] %(message)s",
    datefmt="%H:%M:%S",
)
logger = logging.getLogger("download_papers")

# Project root setup
PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
MANIFEST_PATH = PROJECT_ROOT / "data" / "raw" / "manifest.json"
PAPERS_DIR = PROJECT_ROOT / "data" / "raw" / "papers"
METADATA_DIR = PROJECT_ROOT / "data" / "raw" / "metadata"

# Polite scholarly user-agent
HEADERS = {
    "User-Agent": "ResearchRAG-Academic-Study/1.0 (https://github.com/samueldereje96/ResearchRAG)",
    "Accept": "application/pdf,application/json,*/*",
}

PDF_MAGIC_BYTES = b"%PDF"


def is_valid_pdf(file_path: Path) -> bool:
    """Verifies that the file exists and starts with the PDF magic header."""
    if not file_path.exists() or file_path.stat().st_size < 1000:
        return False
    try:
        with open(file_path, "rb") as f:
            header = f.read(4)
            return header == PDF_MAGIC_BYTES
    except Exception:
        return False


def download_single_paper(client: httpx.Client, entry: Dict[str, Any]) -> bool:
    """
    Downloads a single paper PDF and its metadata.
    Returns True if downloaded or verified, False if failed.
    """
    paper_id = entry["paper_id"]
    title = entry["title"]
    url = entry["url"]

    pdf_target = PAPERS_DIR / f"{paper_id}.pdf"
    meta_target = METADATA_DIR / f"{paper_id}.json"

    # Always ensure metadata is written
    with open(meta_target, "w", encoding="utf-8") as f:
        json.dump(entry, f, indent=2, ensure_ascii=False)

    # Check if PDF is already downloaded and intact
    if is_valid_pdf(pdf_target):
        size_mb = pdf_target.stat().st_size / (1024 * 1024)
        logger.info(f"✓ Already cached: [{paper_id}] ({size_mb:.2f} MB)")
        return True

    logger.info(f"Downloading [{paper_id}]: '{title}'...")
    logger.info(f"  URL: {url}")

    temp_target = PAPERS_DIR / f"{paper_id}.tmp"

    try:
        with client.stream("GET", url) as response:
            if response.status_code != 200:
                logger.error(f"✗ Failed with HTTP status {response.status_code} for {paper_id}")
                return False

            with open(temp_target, "wb") as f:
                for chunk in response.iter_bytes(chunk_size=8192):
                    f.write(chunk)

        # Validate magic bytes
        if not is_valid_pdf(temp_target):
            logger.error(
                f"✗ Validation failed for {paper_id}: Downloaded file does not have valid %PDF signature."
            )
            if temp_target.exists():
                temp_target.unlink()
            return False

        # Atomic rename to final path
        if pdf_target.exists():
            pdf_target.unlink()
        temp_target.rename(pdf_target)

        size_mb = pdf_target.stat().st_size / (1024 * 1024)
        logger.info(f"✓ Successfully downloaded [{paper_id}] ({size_mb:.2f} MB)")
        return True

    except Exception as e:
        logger.error(f"✗ Exception while downloading {paper_id}: {e}")
        if temp_target.exists():
            temp_target.unlink()
        return False


def run_download_pipeline(manifest_path: Path = MANIFEST_PATH) -> None:
    """Executes the batch acquisition pipeline."""
    if not manifest_path.exists():
        logger.error(f"Manifest not found at: {manifest_path}")
        sys.exit(1)

    PAPERS_DIR.mkdir(parents=True, exist_ok=True)
    METADATA_DIR.mkdir(parents=True, exist_ok=True)

    with open(manifest_path, "r", encoding="utf-8") as f:
        manifest: List[Dict[str, Any]] = json.load(f)

    logger.info(f"Loaded manifest with {len(manifest)} papers.")
    logger.info(f"Target Papers Directory:   {PAPERS_DIR}")
    logger.info(f"Target Metadata Directory: {METADATA_DIR}")
    logger.info("-" * 65)

    success_count = 0
    total = len(manifest)

    # Use HTTP client with timeout and redirect support
    with httpx.Client(headers=HEADERS, follow_redirects=True, timeout=30.0) as client:
        for idx, entry in enumerate(manifest, 1):
            logger.info(f"Processing ({idx}/{total}): {entry['paper_id']}")
            ok = download_single_paper(client, entry)
            if ok:
                success_count += 1
            # Polite delay between calls
            time.sleep(1.0)

    logger.info("=" * 65)
    logger.info(f"Acquisition Complete: {success_count}/{total} papers successfully acquired.")


if __name__ == "__main__":
    run_download_pipeline()
