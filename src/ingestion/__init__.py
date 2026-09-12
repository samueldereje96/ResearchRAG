"""
Document ingestion, layout-aware extraction, cleaning, and structural section parsing.
"""

from .cleaner import clean_text, dehyphenate
from .parser import Section, ParsedDocument, parse_pdf, batch_parse_corpus

__all__ = [
    "clean_text",
    "dehyphenate",
    "Section",
    "ParsedDocument",
    "parse_pdf",
    "batch_parse_corpus",
]
