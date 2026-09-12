"""
Text Cleaning and Normalization for Scientific Literature.

Handles Unicode standardization, de-hyphenation across line breaks,
running header/footer filtering, and paragraph whitespace reconstruction.
"""

import re
import unicodedata
from typing import List

# Matches words split across line breaks by hyphens (e.g. "spectro-\ngrams" -> "spectrograms")
# Only merges if the second part starts with a lowercase letter (standard word continuation)
SPLIT_WORD_PATTERN = re.compile(r"(\b[A-Za-z]{2,})-\n([a-z]{2,}\b)")

# Running header/footer noise patterns common in scientific papers
HEADER_NOISE_PATTERNS = [
    # arXiv preprint watermark
    re.compile(r"arXiv:\d{4}\.\d{4,5}(?:v\d+)?\s*\[[a-zA-Z\.\-]+\]\s*\d{1,2}\s+[A-Za-z]+\s+\d{4}", re.IGNORECASE),
    # Standalone page numbers
    re.compile(r"^\s*(?:Page\s+)?\d+(?:\s+of\s+\d+)?\s*$", re.MULTILINE),
    # Common conference/journal footer stamps
    re.compile(r"INTERSPEECH\s+20\d\d\s*[•\-–]\s*.*?(?:\n|$)", re.IGNORECASE),
    re.compile(r"IEEE\s+(?:Reviews\s+in\s+Biomedical\s+Engineering|Access|ICASSP|EMBC).*?(?:\n|$)", re.IGNORECASE),
    re.compile(r"ACM\s+SIGKDD.*?(?:\n|$)", re.IGNORECASE),
]


def normalize_unicode(text: str) -> str:
    """
    Applies NFKC normalization to standardize characters, expanding ligatures
    like 'ﬁ' (\ufb01) into 'fi' and curly quotes into straight quotes.
    """
    normalized = unicodedata.normalize("NFKC", text)
    # Convert corrupted LaTeX \times symbol in dimensions (e.g. 16 \ufffd 16 -> 16x16)
    normalized = re.sub(r"(\d+)\s*\ufffd\s*(\d+)", r"\1x\2", normalized)
    # Replace any remaining dangling replacement characters with quotes or spaces
    normalized = normalized.replace("\ufffd", '"')
    return normalized



def dehyphenate(text: str) -> str:
    """
    Reconstructs words broken by line endings (e.g., 'acous-\ntic' -> 'acoustic').
    Preserves legitimate hyphens in uppercase or compound terms (e.g., 'COVID-19', 'end-to-end').
    """
    return SPLIT_WORD_PATTERN.sub(r"\1\2", text)


def strip_headers_and_footers(text: str) -> str:
    """Removes repetitive publication stamps and standalone page numbers."""
    cleaned = text
    for pattern in HEADER_NOISE_PATTERNS:
        cleaned = pattern.sub("", cleaned)
    return cleaned


def clean_text(raw_text: str) -> str:
    """
    Complete cleaning pipeline:
    1. Unicode normalization (NFKC)
    2. Header/footer artifact removal
    3. De-hyphenation of broken words
    4. Whitespace and newline normalization
    """
    # 1. Unicode normalization
    text = normalize_unicode(raw_text)

    # 2. Header and footer stripping
    text = strip_headers_and_footers(text)

    # 3. Word de-hyphenation
    text = dehyphenate(text)

    # 4. Whitespace cleanup
    # Normalize horizontal whitespace (tabs, non-breaking spaces) to a single space
    text = re.sub(r"[ \t\u00A0]+", " ", text)

    # Clean leading/trailing spaces on individual lines
    lines: List[str] = [line.strip() for line in text.splitlines()]
    text = "\n".join(lines)

    # Collapse 3+ consecutive newlines to double newline (preserving paragraph breaks)
    text = re.sub(r"\n{3,}", "\n\n", text)

    return text.strip()
