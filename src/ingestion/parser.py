"""
Scientific PDF Document Parser.

Extracts text using layout-aware page traversal, identifies scientific
section boundaries (Abstract, Methods, Results, References), and structures
papers into typed, canonical JSONL document representations.
"""

import json
import logging
import re
from pathlib import Path
from typing import Dict, Any, List, Optional

import pypdf
from pydantic import BaseModel, Field

from .cleaner import clean_text

logger = logging.getLogger("parser")

# Section heading patterns
NUMBERED_HEADING_RE = re.compile(
    r"^(?:[0-9]+(?:\.[0-9]+)*|[IVXLCDM]+)\.?\s+([A-Z][A-Za-z0-9\s,\-\(\)\/]{2,80})$"
)
NAMED_LANDMARK_RE = re.compile(
    r"^(Abstract|Introduction|Related Work|Background|Methodology|Methods|Architecture|"
    r"Model Architecture|Experimental Setup|Experiments|Results|Discussion|"
    r"Conclusions?|Acknowledgements?|References)$",
    re.IGNORECASE,
)



class Section(BaseModel):
    """A logical scientific section containing a heading and body text."""
    section_id: str = Field(description="Unique ID within the document, e.g. sec_01")
    heading: str = Field(description="Detected section title, e.g. '1. Introduction'")
    text: str = Field(description="Cleaned, normalized body text of the section")


class ParsedDocument(BaseModel):
    """The canonical internal representation of an ingested scientific paper."""
    paper_id: str
    title: str
    authors: List[str]
    year: Optional[int] = None
    venue: str
    arxiv_id: Optional[str] = None
    doi: Optional[str] = None
    category: str
    abstract: str
    sections: List[Section]
    total_pages: int
    total_characters: int


def is_heading(line: str) -> Optional[str]:
    """
    Determines if a line is a section heading.
    Returns the normalized heading string if matched, otherwise None.
    """
    stripped = line.strip()
    if not stripped or len(stripped) > 85 or len(stripped) < 3:
        return None

    # Do not treat sentences ending in terminal punctuation as headings
    if stripped.endswith((".", ";", ":", ",")) and not stripped.startswith("Index Terms"):
        return None

    # Filter out chart axis ticks (e.g. "04 Jan 04 Feb 04 Mar" or repeated numbers/months)
    if len(re.findall(r"\b\d{1,2}\s+[A-Za-z]{3}\b", stripped)) > 1:
        return None

    # Filter out lines that are primarily table column headers or numbers
    if len(re.findall(r"\b\d+\b", stripped)) > 3:
        return None

    # Check named landmark (e.g. "Abstract", "References", "Conclusions")
    if NAMED_LANDMARK_RE.match(stripped):
        return stripped

    # Check numbered heading (e.g. "1. Introduction", "2.1 Feature Extraction")
    match = NUMBERED_HEADING_RE.match(stripped)
    if match:
        # Avoid zero-padded numbers or large numbers unlikely to be sections (>30)
        lead_num = re.match(r"^(\d+)", stripped)
        if lead_num and (int(lead_num.group(1)) > 30 or (lead_num.group(1).startswith("0") and len(lead_num.group(1)) > 1)):
            return None
        return stripped

    return None



def parse_pdf(pdf_path: Path, metadata_path: Optional[Path] = None) -> ParsedDocument:
    """
    Parses a single scientific PDF file:
    1. Extracts text per page.
    2. Cleans text (Unicode NFKC, dehyphenation, header stripping).
    3. Segments text into logical sections.
    4. Merges with paper metadata.
    """
    # Extract the Paper ID using .stem
    paper_id = pdf_path.stem

    # Load canonical metadata if available
    meta: Dict[str, Any] = {}
    if metadata_path and metadata_path.exists():
        with open(metadata_path, "r", encoding="utf-8") as f:
            meta = json.load(f)

    reader = pypdf.PdfReader(str(pdf_path))
    total_pages = len(reader.pages)

    # Extract all page text
    raw_pages: List[str] = []
    for page in reader.pages:
        page_text = page.extract_text()
        raw_pages.append(clean_text(page_text))

    full_text = "\n\n".join(raw_pages)
    total_characters = len(full_text)

    # Segment into sections by identifying headings
    lines = full_text.splitlines()
    sections: List[Section] = []

    current_heading = "Preamble / Header"
    parent_heading: Optional[str] = None
    current_body_lines: List[str] = []
    sec_counter = 0

    def commit_section():
        nonlocal sec_counter, current_body_lines, current_heading, parent_heading
        body = "\n".join(current_body_lines).strip()
        if body:
            # Build display heading (hierarchical if applicable)
            display_heading = current_heading
            if parent_heading and not current_heading.startswith(parent_heading):
                display_heading = f"{parent_heading} > {current_heading}"

            sections.append(
                Section(
                    section_id=f"sec_{sec_counter:02d}",
                    heading=display_heading,
                    text=body,
                )
            )
            sec_counter += 1
            parent_heading = None
        else:
            # If a heading has no text and is immediately followed by a sub-section,
            # preserve it as the parent prefix for the next section
            if current_heading != "Preamble / Header":
                parent_heading = current_heading
        current_body_lines = []

    for line in lines:
        detected = is_heading(line)
        if detected:
            commit_section()
            current_heading = detected
        else:
            if line.strip():
                current_body_lines.append(line.strip())

    # Commit final section
    commit_section()


    # Extract abstract text: look in sections for "Abstract", otherwise fallback to metadata
    abstract_text = meta.get("abstract", "")
    for s in sections:
        if s.heading.lower() == "abstract" and s.text:
            abstract_text = s.text
            break

    return ParsedDocument(
        paper_id=paper_id,
        title=meta.get("title", paper_id),
        authors=meta.get("authors", []),
        year=meta.get("year"),
        venue=meta.get("venue", "Unknown"),
        arxiv_id=meta.get("arxiv_id"),
        doi=meta.get("doi"),
        category=meta.get("category", "general"),
        abstract=abstract_text,
        sections=sections,
        total_pages=total_pages,
        total_characters=total_characters,
    )


def batch_parse_corpus(
    papers_dir: Path, metadata_dir: Path, output_jsonl: Path
) -> List[ParsedDocument]:
    """
    Parses all PDFs in papers_dir, matches them with metadata_dir,
    and writes the results into a single documents.jsonl file.
    """
    output_jsonl.parent.mkdir(parents=True, exist_ok=True)
    pdf_files = sorted(papers_dir.glob("*.pdf"))

    logger.info(f"Starting batch parsing for {len(pdf_files)} papers...")
    parsed_docs: List[ParsedDocument] = []

    with open(output_jsonl, "w", encoding="utf-8") as out_f:
        for idx, pdf_path in enumerate(pdf_files, 1):
            paper_id = pdf_path.stem
            meta_path = metadata_dir / f"{paper_id}.json"
            try:
                doc = parse_pdf(pdf_path, meta_path)
                parsed_docs.append(doc)
                out_f.write(doc.model_dump_json() + "\n")
                logger.info(
                    f"[{idx:02d}/{len(pdf_files):02d}] Parsed {paper_id}: "
                    f"{len(doc.sections)} sections, {doc.total_pages} pages, {doc.total_characters} chars"
                )
            except Exception as e:
                logger.error(f"Failed to parse {paper_id}: {e}")

    logger.info(f"Batch parsing complete. Saved {len(parsed_docs)} documents to {output_jsonl}")
    return parsed_docs
