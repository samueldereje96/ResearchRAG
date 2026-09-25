"""
Automated Test Suite for FastAPI REST Endpoints.
Uses FastAPI TestClient to validate contracts, status codes, and JSON responses.
"""

import sys
from pathlib import Path

# Add project root to sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from fastapi.testclient import TestClient
from src.api.main import app


def test_endpoints():
    print("\n--- Starting FastAPI Server Endpoint Tests ---")
    with TestClient(app) as client:
        # 1. Health Endpoint
        print("\n1. Testing GET /api/health...")
        res = client.get("/api/health")
        assert res.status_code == 200, f"Expected 200, got {res.status_code}"
        data = res.json()
        print("  Status:", data["status"])
        print("  Papers Count:", data["papers_count"])
        print("  Chunks Count:", data["chunks_count"])
        print("  Active Indices:", data["active_indices"])
        assert data["papers_count"] == 35
        assert data["chunks_count"] == 2144
        print("  [PASS] /api/health verified.")

        # 2. Models Endpoint
        print("\n2. Testing GET /api/models...")
        res = client.get("/api/models")
        assert res.status_code == 200
        data = res.json()
        print("  Default Model:", data["default_model"])
        print("  Discovered Models:", data["models"])
        assert len(data["models"]) > 0
        print("  [PASS] /api/models verified.")

        # 3. Papers Catalog Endpoint
        print("\n3. Testing GET /api/papers...")
        res = client.get("/api/papers")
        assert res.status_code == 200
        papers = res.json()
        print(f"  Retrieved {len(papers)} papers.")
        assert len(papers) == 35

        # Test filter
        res_filtered = client.get("/api/papers?search=Coswara")
        assert res_filtered.status_code == 200
        filtered = res_filtered.json()
        print(f"  Search filter 'Coswara': {len(filtered)} papers found.")
        assert len(filtered) >= 1
        print("  [PASS] /api/papers verified.")

        # 4. Paper Detail Endpoint
        print("\n4. Testing GET /api/papers/{paper_id}...")
        paper_id = "gong_2021_ast_2104_01778"
        res = client.get(f"/api/papers/{paper_id}")
        assert res.status_code == 200
        paper = res.json()
        print("  Title:", paper["title"])
        print("  Total Sections:", paper["total_sections"])
        assert paper["total_sections"] > 0
        print("  [PASS] /api/papers/{paper_id} verified.")

        # 5. Pure Retrieval Endpoint (No LLM generation)
        print("\n5. Testing POST /api/retrieve (Inspection)...")
        payload = {
            "query": "Audio Spectrogram Transformer patch projection",
            "top_k": 3,
            "mode": "hybrid",
            "fusion": "rrf",
        }
        res = client.post("/api/retrieve", json=payload)
        assert res.status_code == 200
        ret_data = res.json()
        print(f"  Retrieval Time: {ret_data['retrieval_time_ms']:.2f} ms")
        print(f"  Retrieved {len(ret_data['chunks'])} chunks:")
        for c in ret_data["chunks"]:
            print(f"    - [{c['score']:.4f}] Paper: {c['paper_id']} | Section: {c['section_title']}")
        assert len(ret_data["chunks"]) == 3
        print("  [PASS] POST /api/retrieve verified.")

        # 6. Benchmark Summary Endpoint
        print("\n6. Testing GET /api/benchmark/summary...")
        res = client.get("/api/benchmark/summary")
        assert res.status_code == 200
        bench_data = res.json()
        print(f"  Benchmark Strategies Evaluated: {len(bench_data['results'])}")
        for r in bench_data["results"]:
            print(f"    - {r['pipeline']:<35} MRR: {r['mrr']:.3f} | Latency: {r['mean_latency_ms']:.1f}ms")
        assert len(bench_data["results"]) == 5
        print("  [PASS] GET /api/benchmark/summary verified.")

        # 7. End-to-End Query Endpoint (using fast qwen2.5:3b)
        print("\n7. Testing POST /api/query (End-to-End RAG)...")
        query_payload = {
            "question": "What is the Audio Spectrogram Transformer architecture?",
            "top_k": 3,
            "mode": "hybrid",
            "fusion": "rrf",
            "model": "qwen2.5:3b",
            "temperature": 0.1,
            "max_tokens": 256,
        }
        res = client.post("/api/query", json=query_payload)
        assert res.status_code == 200
        rag_data = res.json()
        print(f"  Model: {rag_data['model']}")
        print(f"  Retrieval Latency:  {rag_data['retrieval_time_ms']:.1f} ms")
        print(f"  Generation Latency: {rag_data['generation_time_ms']:.1f} ms")
        print(f"  Tokens per second:  {rag_data.get('tokens_per_second')} tok/s")
        print(f"  Tokens Generated:   {rag_data.get('tokens_generated')}")
        print(f"  Citations Count:    {len(rag_data['citations'])}")
        print("  Answer Snippet:\n   ", rag_data["answer"][:180] + "...")
        assert len(rag_data["answer"]) > 30
        assert "tokens_per_second" in rag_data
        print("  [PASS] POST /api/query verified.")

    print("\n==================================================")
    print("  ALL 7 FASTAPI REST ENDPOINTS SUCCESSFULLY PASSED! ")
    print("==================================================\n")


if __name__ == "__main__":
    test_endpoints()
