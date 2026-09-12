"""
Context & Section-Aware Chunker.

Chunks within section boundaries, respects paragraph/sentence breaks,
and prepends hierarchical paper & section metadata to maximize semantic grounding.
"""

import re
from typing import Dict, Any, List
from .base import Chunk, BaseChunker


class SectionAwareChunker(BaseChunker):
    """
    Splits text within section boundaries while injecting hierarchical context.
    """

    def __init__(self, target_chunk_size: int = 700, min_chunk_size: int = 150):
        self.target_chunk_size = target_chunk_size
        self.min_chunk_size = min_chunk_size

    def _split_section_text(self, text: str) -> List[str]:
        """Splits section text into chunks respecting paragraph and sentence boundaries."""
        if len(text) <= self.target_chunk_size:
            return [text.strip()] if text.strip() else []

        # Try splitting by paragraphs first
        paragraphs = [p.strip() for p in text.split("\n\n") if p.strip()]
        chunks = []
        current_chunk = []
        current_len = 0

        for para in paragraphs:
            para_len = len(para)
            if current_len + para_len <= self.target_chunk_size:
                current_chunk.append(para)
                current_len += para_len + 2
            else:
                if current_chunk:
                    chunks.append("\n\n".join(current_chunk))
                    current_chunk = []
                    current_len = 0

                # If paragraph itself is too large, split by sentences
                if para_len > self.target_chunk_size:
                    sentences = re.split(r"(?<=[.!?])\s+", para)
                    sub_chunk = []
                    sub_len = 0
                    for sent in sentences:
                        s_len = len(sent)
                        if sub_len + s_len <= self.target_chunk_size:
                            sub_chunk.append(sent)
                            sub_len += s_len + 1
                        else:
                            if sub_chunk:
                                chunks.append(" ".join(sub_chunk))
                            sub_chunk = [sent]
                            sub_len = s_len
                    if sub_chunk:
                        current_chunk = [" ".join(sub_chunk)]
                        current_len = sub_len
                else:
                    current_chunk.append(para)
                    current_len = para_len

        if current_chunk:
            chunks.append("\n\n".join(current_chunk))

        # Filter out tiny residual fragments (< min_chunk_size) by merging with previous
        refined_chunks = []
        for c in chunks:
            if refined_chunks and len(c) < self.min_chunk_size:
                refined_chunks[-1] = f"{refined_chunks[-1]}\n\n{c}"
            else:
                refined_chunks.append(c)

        return refined_chunks

    def chunk_document(self, doc: Dict[str, Any]) -> List[Chunk]:
        paper_id = doc["paper_id"]
        paper_title = doc.get("title", paper_id)
        year = doc.get("year", "")
        year_str = f" ({year})" if year else ""

        chunks: List[Chunk] = []
        chunk_idx = 0

        sections = doc.get("sections", [])
        for sec in sections:
            sec_id = sec.get("section_id", "sec_00")
            heading = sec.get("heading", "General")
            text = sec.get("text", "").strip()

            if not text or heading.lower().startswith("references"):
                # Skip bibliography / empty text for main content index
                continue

            sub_texts = self._split_section_text(text)
            for sub in sub_texts:
                # Context-aware prefix injected to provide grounding to embeddings & LLM
                context_prefix = f"[Paper: {paper_title}{year_str}] [Section: {heading}]\n"
                full_payload = f"{context_prefix}{sub}"

                chunk = Chunk(
                    chunk_id=f"{paper_id}_{sec_id}_c{chunk_idx:03d}",
                    paper_id=paper_id,
                    paper_title=paper_title,
                    section_id=sec_id,
                    section_heading=heading,
                    text=full_payload,
                    char_count=len(full_payload),
                    chunk_index=chunk_idx,
                    strategy="section_aware",
                )
                chunks.append(chunk)
                chunk_idx += 1

        return chunks
