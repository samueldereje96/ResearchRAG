"""
Naive Fixed-Size Sliding Window Chunker.

Acts as the project baseline: slices document text into fixed-character windows
with fixed overlap, agnostic of section boundaries and document structure.
"""

from typing import Dict, Any, List
from .base import Chunk, BaseChunker


class FixedSizeChunker(BaseChunker):
    """
    Slices raw document text into fixed-size windows with sliding overlap.
    """

    def __init__(self, chunk_size: int = 600, overlap: int = 60):
        if overlap >= chunk_size:
            raise ValueError("Overlap must be smaller than chunk_size.")
        self.chunk_size = chunk_size
        self.overlap = overlap
        self.stride = chunk_size - overlap

    def chunk_document(self, doc: Dict[str, Any]) -> List[Chunk]:
        paper_id = doc["paper_id"]
        paper_title = doc.get("title", paper_id)

        # Reconstruct flat text from sections or abstract
        parts = []
        if doc.get("abstract"):
            parts.append(f"Abstract\n{doc['abstract']}")
        for sec in doc.get("sections", []):
            if sec.get("heading") != "Abstract":
                parts.append(f"{sec.get('heading', '')}\n{sec.get('text', '')}")

        full_text = "\n\n".join(parts).strip()
        if not full_text:
            return []

        chunks: List[Chunk] = []
        start = 0
        chunk_idx = 0
        text_len = len(full_text)

        while start < text_len:
            end = min(start + self.chunk_size, text_len)
            chunk_slice = full_text[start:end].strip()

            if chunk_slice:
                chunk = Chunk(
                    chunk_id=f"{paper_id}_fix_{chunk_idx:03d}",
                    paper_id=paper_id,
                    paper_title=paper_title,
                    section_id=None,
                    section_heading=None,
                    text=chunk_slice,
                    char_count=len(chunk_slice),
                    chunk_index=chunk_idx,
                    strategy="fixed_size",
                )
                chunks.append(chunk)
                chunk_idx += 1

            start += self.stride
            if start >= text_len:
                break

        return chunks
