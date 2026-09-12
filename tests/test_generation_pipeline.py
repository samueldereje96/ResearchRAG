"""
Validation test for Model-Independent Generation Layer and End-to-End Pipeline.
Runs live queries against section-aware dense index using models from local Ollama.
"""

import sys
from pathlib import Path

# Add project root to sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from src.generation.ollama_client import OllamaClient
from src.pipeline import ScientificRAGPipeline


def test_model_listing():
    print("\n--- 1. Testing Ollama Dynamic Model Discovery ---")
    client = OllamaClient()
    models = client.list_models()
    print(f"Discovered {len(models)} installed models:")
    for m in models:
        print(f"  - {m}")
    assert len(models) > 0, "No models discovered in Ollama!"
    assert any("llama3.1" in m or "qwen" in m for m in models), "Expected standard models in Ollama list."
    print("[PASS] Dynamic model discovery verified.")


def test_end_to_end_query():
    print("\n--- 2. Testing End-to-End RAG Pipeline (Model: llama3.1:8b) ---")
    pipeline = ScientificRAGPipeline(
        index_prefix=Path("data/indices/section_dense"),
        default_model="llama3.1:8b"
    )

    query = "What audio spectrogram features and data augmentation techniques are applied to cough sound classification?"
    print(f"Query: {query}\n")

    result = pipeline.query(question=query, top_k=4, model="llama3.1:8b", temperature=0.1)

    print(f"Model Used: {result.model}")
    print(f"Retrieval Latency:  {result.retrieval_time_ms:.1f} ms")
    print(f"Generation Latency: {result.generation_time_ms:.1f} ms")
    print(f"Total Latency:      {result.total_time_ms:.1f} ms")
    print(f"Tokens Generated:   {result.tokens_generated} tokens")
    print("\nGenerated Scientific Answer:")
    print("=" * 60)
    print(result.answer)
    print("=" * 60)

    print(f"\nExtracted Citations ({len(result.citations)}):")
    for cit in result.citations:
        print(f"  [{cit.passage_id}] Paper: {cit.paper_id} | Section: {cit.section_title} (Cosine: {cit.score:.4f})")

    assert len(result.answer.strip()) > 50, "Generated answer is too short!"
    assert len(result.citations) > 0, "No citations extracted from generated answer!"
    print("\n[PASS] End-to-end RAG with citations successfully verified.")


def test_model_switching():
    print("\n--- 3. Testing Dynamic Model Switching (Model: qwen2.5:3b) ---")
    pipeline = ScientificRAGPipeline(
        index_prefix=Path("data/indices/section_dense"),
    )

    query = "What machine learning models are evaluated for respiratory sound diagnosis?"
    result = pipeline.query(question=query, top_k=3, model="qwen2.5:3b", temperature=0.1)

    print(f"Switched to Model: {result.model}")
    print(f"Generation Latency: {result.generation_time_ms:.1f} ms")
    print(f"Tokens Generated:   {result.tokens_generated} tokens")
    print(f"Citations extracted: {len(result.citations)}")
    print("Answer snippet:")
    print(result.answer[:300] + "...\n")

    assert result.model == "qwen2.5:3b"
    assert len(result.answer.strip()) > 50
    print("[PASS] Seamless model switching verified.")


if __name__ == "__main__":
    test_model_listing()
    test_end_to_end_query()
    test_model_switching()
