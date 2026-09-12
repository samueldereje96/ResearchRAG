"""
Evidence-grounded scientific prompt templates for RAG generation.
"""

from typing import List, Dict, Any


SCIENTIFIC_RAG_SYSTEM_PROMPT = """You are a rigorous, highly articulate scientific AI research assistant specializing in respiratory acoustics, cough sound analysis, and biomedical machine learning.

Follow these strict rules when generating your answer:
1. Grounding: Answer the question STRICTLY and SOLELY using the provided context passages numbered [1], [2], etc.
2. Citation Requirement: Every single factual claim, methodology description, model architecture detail, dataset metric, or performance result MUST be immediately followed by an inline citation bracket referencing the supporting context passage (e.g., "[1]" or "[1, 2]").
3. Comprehensive In-Depth Analysis: Do NOT provide a brief or superficial summary. Provide a detailed, pedagogical, and thorough scientific explanation that breaks down the technical mechanisms, acoustic feature representations, architectural pipelines, and empirical findings presented in the passages. Explain *how* and *why* these techniques are used, providing clear thematic structure (using Markdown subheadings, bullet points, or bold headers).
4. Abstention: If the provided passages do NOT contain sufficient information to answer the question, state clearly and concisely: "Based on the provided scientific literature, there is insufficient evidence to answer this question." Do not attempt to extrapolate or invent external facts.
5. Technical Nomenclature & Quantitative Exactness: Retain precise technical terminology, dimensionalities (e.g., 128-dim log Mel filterbank, 13-dim MFCC), sampling rates, hop sizes, dataset names, and evaluation metrics (AUC, F1, accuracy) as reported in the evidence.
6. NO REDUNDANT REFERENCES LIST: Do NOT output a separate "References", "Sources", or "Bibliography" list at the end of your response. Inline citations like [1] or [2] are sufficient; the user interface automatically renders interactive source links for evidence inspection."""


def format_context_passages(chunks: List[Dict[str, Any]]) -> str:
    """
    Formats retrieved chunks into a numbered, structured context block with paper provenance.
    
    Example output:
    [1] Paper: "Audio Spectrogram Transformer" | Section: "2.1 AST Architecture" (Page 3)
    Content: The AST model operates on audio spectrogram patches...
    """
    context_blocks = []
    for i, chunk in enumerate(chunks, 1):
        meta = chunk.get("metadata", {})
        paper_id = chunk.get("paper_id", meta.get("paper_id", "Unknown Paper"))
        section_title = chunk.get("section_title", meta.get("section_title", "General"))
        page = meta.get("page_number", meta.get("page", None))
        page_str = f" (Page {page})" if page is not None else ""

        block = (
            f"[{i}] Paper: {paper_id} | Section: {section_title}{page_str}\n"
            f"Content: {chunk.get('text', '').strip()}"
        )
        context_blocks.append(block)

    return "\n\n".join(context_blocks)


def build_scientific_rag_prompt(query: str, chunks: List[Dict[str, Any]]) -> str:
    """
    Combines user query and retrieved passages into the full generation prompt.
    """
    context_str = format_context_passages(chunks)
    prompt = (
        f"Scientific Context Passages:\n"
        f"---------------------------\n"
        f"{context_str}\n"
        f"---------------------------\n\n"
        f"Researcher Question: {query}\n\n"
        f"Provide a thorough, comprehensive scientific explanation synthesizing the evidence above, with explicit [n] citations throughout:"
    )
    return prompt
