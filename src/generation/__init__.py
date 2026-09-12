from .base import BaseLLMClient, LLMResponse
from .ollama_client import OllamaClient
from .prompt_templates import (
    SCIENTIFIC_RAG_SYSTEM_PROMPT,
    format_context_passages,
    build_scientific_rag_prompt,
)

__all__ = [
    "BaseLLMClient",
    "LLMResponse",
    "OllamaClient",
    "SCIENTIFIC_RAG_SYSTEM_PROMPT",
    "format_context_passages",
    "build_scientific_rag_prompt",
]
