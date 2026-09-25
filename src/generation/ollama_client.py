"""
Ollama HTTP API Client for Local Model-Independent Generation.
Connects directly to local Ollama (including WSL2 via localhost forwarding).
"""

import logging
import time
from typing import List, Dict, Any, Optional

import httpx

from .base import BaseLLMClient, LLMResponse

logger = logging.getLogger("ollama_client")

DEFAULT_OLLAMA_HOST = "http://localhost:11434"
DEFAULT_MODEL = "llama3.1:8b"


class OllamaClient(BaseLLMClient):
    """
    Model-independent client for local Ollama server.
    Dynamically queries installed models and supports per-request model routing.
    """

    def __init__(
        self,
        base_url: str = DEFAULT_OLLAMA_HOST,
        default_model: str = DEFAULT_MODEL,
        timeout: float = 120.0,
    ):
        self.base_url = base_url.rstrip("/")
        self.default_model = default_model
        self.timeout = timeout

    def is_alive(self) -> bool:
        """Checks if the Ollama service is reachable."""
        try:
            with httpx.Client(timeout=3.0) as client:
                resp = client.get(f"{self.base_url}/api/tags")
                return resp.status_code == 200
        except Exception:
            return False

    def list_models(self) -> List[str]:
        """
        Queries Ollama /api/tags and returns the list of installed model tags.
        """
        url = f"{self.base_url}/api/tags"
        try:
            with httpx.Client(timeout=self.timeout) as client:
                resp = client.get(url)
                resp.raise_for_status()
                data = resp.json()
                models = [m["name"] for m in data.get("models", [])]
                return sorted(models)
        except httpx.ConnectError:
            logger.error(f"Cannot connect to Ollama at {self.base_url}. Is the service running?")
            raise ConnectionError(
                f"Could not connect to Ollama at {self.base_url}. "
                f"Ensure Ollama is running (`ollama serve`)."
            )
        except Exception as e:
            logger.error(f"Failed to fetch model list: {e}")
            raise

    def generate(
        self,
        prompt: str,
        system: Optional[str] = None,
        model: Optional[str] = None,
        temperature: float = 0.1,
        max_tokens: int = 1024,
        num_ctx: int = 65536,
    ) -> LLMResponse:
        """
        Executes a completion using Ollama's chat API.
        
        Args:
            prompt: User-facing prompt (including context and question).
            system: Optional system instructions.
            model: Specific model tag to use (defaults to self.default_model).
            temperature: Sampling temperature (0.0 - 1.0).
            max_tokens: Maximum tokens in generated response.
            num_ctx: Size of context window (default 65,536 tokens).
        """
        selected_model = model or self.default_model
        url = f"{self.base_url}/api/chat"

        messages = []
        if system:
            messages.append({"role": "system", "content": system})
        messages.append({"role": "user", "content": prompt})

        payload = {
            "model": selected_model,
            "messages": messages,
            "stream": False,
            "options": {
                "temperature": float(temperature),
                "num_predict": int(max_tokens),
                "num_ctx": int(num_ctx),
            },
        }

        start_time = time.perf_counter()
        try:
            with httpx.Client(timeout=self.timeout) as client:
                resp = client.post(url, json=payload)
                resp.raise_for_status()
                data = resp.json()
        except httpx.ConnectError:
            raise ConnectionError(
                f"Could not connect to Ollama at {self.base_url}. "
                f"Verify that Ollama is running."
            )
        except httpx.HTTPStatusError as e:
            raise RuntimeError(f"Ollama returned HTTP error {e.response.status_code}: {e.response.text}")
        except Exception as e:
            raise RuntimeError(f"Error during Ollama generation: {e}")

        total_duration_ms = (time.perf_counter() - start_time) * 1000.0

        message_content = data.get("message", {}).get("content", "")
        eval_count = data.get("eval_count")
        prompt_eval_count = data.get("prompt_eval_count")
        eval_duration_ns = data.get("eval_duration")

        tokens_per_sec = None
        if eval_count:
            if eval_duration_ns and eval_duration_ns > 0:
                tokens_per_sec = round(eval_count / (eval_duration_ns / 1e9), 2)
            elif total_duration_ms > 0:
                tokens_per_sec = round(eval_count / (total_duration_ms / 1000.0), 2)

        return LLMResponse(
            content=message_content,
            model=selected_model,
            total_duration_ms=total_duration_ms,
            prompt_eval_count=prompt_eval_count,
            eval_count=eval_count,
            tokens_per_second=tokens_per_sec,
            raw_response=data,
        )

    def stream_chat(
        self,
        prompt: str,
        system: Optional[str] = None,
        model: Optional[str] = None,
        temperature: float = 0.1,
        max_tokens: int = 2048,
        num_ctx: int = 65536,
    ):
        """
        Streams response tokens from Ollama /api/chat.
        Yields events:
        - {"type": "token", "delta": str, "token_index": int}
        - {"type": "done", "model": str, "total_duration_ms": float, "tokens_per_second": float, "prompt_eval_count": int, "eval_count": int}
        """
        import json

        selected_model = model or self.default_model
        url = f"{self.base_url}/api/chat"

        messages = []
        if system:
            messages.append({"role": "system", "content": system})
        messages.append({"role": "user", "content": prompt})

        payload = {
            "model": selected_model,
            "messages": messages,
            "stream": True,
            "options": {
                "temperature": float(temperature),
                "num_predict": int(max_tokens),
                "num_ctx": int(num_ctx),
            },
        }

        start_time = time.perf_counter()
        first_token_time = None
        token_count = 0
        try:
            with httpx.Client(timeout=self.timeout) as client:
                with client.stream("POST", url, json=payload) as response:
                    response.raise_for_status()
                    for line in response.iter_lines():
                        if not line:
                            continue
                        try:
                            chunk = json.loads(line)
                        except json.JSONDecodeError:
                            continue

                        msg = chunk.get("message", {})
                        content_delta = msg.get("content", "")
                        if content_delta:
                            token_count += 1
                            if first_token_time is None:
                                first_token_time = time.perf_counter()
                            yield {
                                "type": "token",
                                "delta": content_delta,
                                "token_index": token_count,
                            }

                        if chunk.get("done", False):
                            total_duration_ms = (time.perf_counter() - start_time) * 1000.0
                            eval_count = chunk.get("eval_count") or token_count
                            eval_duration_ns = chunk.get("eval_duration")

                            if eval_duration_ns and eval_duration_ns > 0:
                                tokens_per_sec = round(eval_count / (eval_duration_ns / 1e9), 2)
                            elif first_token_time and token_count > 0:
                                stream_dur_sec = max(0.001, time.perf_counter() - first_token_time)
                                tokens_per_sec = round(token_count / stream_dur_sec, 2)
                            elif total_duration_ms > 0 and eval_count > 0:
                                tokens_per_sec = round(eval_count / (total_duration_ms / 1000.0), 2)
                            else:
                                tokens_per_sec = 0.0

                            yield {
                                "type": "done",
                                "model": selected_model,
                                "total_duration_ms": total_duration_ms,
                                "tokens_per_second": tokens_per_sec,
                                "prompt_eval_count": chunk.get("prompt_eval_count"),
                                "eval_count": eval_count,
                            }
                            return
        except httpx.ConnectError:
            raise ConnectionError(
                f"Could not connect to Ollama at {self.base_url}. Verify that Ollama is running."
            )
        except Exception as e:
            raise RuntimeError(f"Error during streaming Ollama generation: {e}")

