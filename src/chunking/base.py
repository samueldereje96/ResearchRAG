"""
Base chunking abstractions and data schemas.
"""

from abc import ABC, abstractmethod
from typing import Dict, Any, List, Optional
from pydantic import BaseModel, Field


class Chunk(BaseModel):
    """The canonical retrieval unit stored in the index."""
    chunk_id: str = Field(description="Unique ID, e.g. ast_gong_2021_c001")
    paper_id: str = Field(description="Canonical paper ID")
    paper_title: str = Field(description="Title of the paper")
    section_id: Optional[str] = Field(default=None, description="Section ID if available")
    section_heading: Optional[str] = Field(default=None, description="Section heading if available")
    text: str = Field(description="The text payload to embed and retrieve")
    char_count: int = Field(description="Character count of the payload")
    chunk_index: int = Field(description="Sequential index within the document")
    strategy: str = Field(description="Strategy name: 'fixed_size' or 'section_aware'")


class BaseChunker(ABC):
    """Abstract base class for all chunking strategies."""

    @abstractmethod
    def chunk_document(self, doc: Dict[str, Any]) -> List[Chunk]:
        """Splits a single ParsedDocument dictionary into a list of Chunks."""
        pass

    def chunk_corpus(self, docs: List[Dict[str, Any]]) -> List[Chunk]:
        """Splits a list of ParsedDocuments into chunks."""
        all_chunks: List[Chunk] = []
        for doc in docs:
            all_chunks.extend(self.chunk_document(doc))
        return all_chunks
