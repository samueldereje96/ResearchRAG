"""
Document chunking package: Fixed-size baseline chunking and Section-aware chunking.
"""

from .base import Chunk, BaseChunker
from .fixed_chunker import FixedSizeChunker
from .section_chunker import SectionAwareChunker

__all__ = [
    "Chunk",
    "BaseChunker",
    "FixedSizeChunker",
    "SectionAwareChunker",
]
