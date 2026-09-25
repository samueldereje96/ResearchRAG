"""
Base data structures and interface for LLM clients.
"""

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import List, Dict, Any, Optional


@dataclass
class LLMResponse:
    """Standardized response container across any LLM backend."""
    content: str
    model: str
    total_duration_ms: float
    prompt_eval_count: Optional[int] = None
    eval_count: Optional[int] = None
    tokens_per_second: Optional[float] = None
    raw_response: Dict[str, Any] = field(default_factory=dict)


class BaseLLMClient(ABC):
    """Abstract interface for local or remote LLMs."""

    @abstractmethod
    def list_models(self) -> List[str]:
        """Returns the list of available model identifiers."""
        pass

    @abstractmethod
    def generate(
        self,
        prompt: str,
        system: Optional[str] = None,
        model: Optional[str] = None,
        temperature: float = 0.1,
        max_tokens: int = 1024,
    ) -> LLMResponse:
        """Generates a text completion given a prompt and configuration."""
        pass
