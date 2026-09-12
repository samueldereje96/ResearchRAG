"""
Inspection script to verify single paper parsing.
"""

import sys
from pathlib import Path

# Ensure project root is in sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from src.ingestion.parser import parse_pdf


pdf_path = Path("data/raw/papers/ast_gong_2021.pdf")
meta_path = Path("data/raw/metadata/ast_gong_2021.json")

doc = parse_pdf(pdf_path, meta_path)

print("=" * 60)
print("=== PARSED DOCUMENT SUMMARY ===")
print(f"Paper ID:    {doc.paper_id}")
print(f"Title:       {doc.title}")
print(f"Authors:     {', '.join(doc.authors)}")
print(f"Year:        {doc.year}")
print(f"Total Pages: {doc.total_pages}")
print(f"Total Chars: {doc.total_characters}")
print(f"Sections:    {len(doc.sections)}")
print("=" * 60)

print("\n=== DETECTED SECTIONS ===")
for s in doc.sections:
    preview = s.text[:80].replace("\n", " ") if s.text else "[EMPTY]"
    print(f"  [{s.section_id}] '{s.heading}' ({len(s.text):5d} chars) -> {preview}...")

print("\n=== SAMPLE SECTION: 1. Introduction (First 400 chars) ===")
for s in doc.sections:
    if "Introduction" in s.heading:
        print(s.text[:400])
        break

print("\n=== SAMPLE SECTION: 2. Audio Spectrogram Transformer (First 400 chars) ===")
for s in doc.sections:
    if "Audio Spectrogram Transformer" in s.heading:
        print(s.text[:400])
        break
