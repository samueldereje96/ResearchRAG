# Phase 5: FastAPI Backend Server & REST API Architecture

## 1. Overview & Objectives
This document details the architecture, design patterns, mathematical and technical concepts, and endpoint contracts of the **FastAPI Backend Server** (`src/api/`).

The server exposes our core Python scientific RAG engine—embedding matrices, BM25 indices, cross-encoder rerankers, and local WSL Ollama generation—over high-performance, asynchronous REST endpoints for consumption by the React web interface.

---

## 2. Pedagogical First Principles

### 1. What Problem Does It Solve?
While command-line execution is ideal for automated testing, an interactive scientific research assistant requires an intuitive web user interface. An API server acts as the **decoupled protocol layer** between the user-facing frontend and the computation-heavy Python backend.

### 2. Why Is It Necessary?
- **In-Memory Model Warmup**: Loading embedding models (`BAAI/bge-small-en-v1.5`), BM25 inverted indices, and Cross-Encoder weights takes seconds from disk. The FastAPI server keeps them in RAM across requests, enabling sub-20ms retrieval times.
- **Client Agnosticism**: Standard HTTP/JSON contracts enable web browsers, CLI clients, or mobile apps to interact with the exact same system without code changes.
- **Defensive Type Validation**: In scientific QA, invalid inputs (e.g., negative temperatures, out-of-bounds Top-K, empty queries) are intercepted and rejected with informative HTTP 422 errors before reaching the inference pipelines.

### 3. Conceptual Mechanism
```
[React Frontend (Port 5173)]
             │ HTTP REST (fetch / axios)
             ▼
[Uvicorn ASGI Server (Port 8000)]
             │
             ▼
[FastAPI Route Handlers]
 ├── Pydantic Input Validation
 ├── CORS Middleware (Cross-Origin Resource Sharing)
 ├── In-Memory State Cache (Warm Pipeline, 35 Papers, 2,144 Chunks)
             │
             ▼
[ScientificRAGPipeline] (Dense / Sparse / Hybrid RRF / Reranker)
             │
             ▼
[WSL2 Ollama API] (http://localhost:11434)
```

### 4. Mathematical and Technical Concepts

#### A. Asynchronous Event Loops (`asyncio`) and Non-Blocking I/O
Traditional synchronous web servers (e.g., WSGI like Flask/Gunicorn) dedicate an entire operating system thread to each client request. Because LLM generation is I/O-bound (waiting for token streams over network sockets), synchronous servers quickly exhaust their thread pools.
FastAPI runs on the **Asynchronous Server Gateway Interface (ASGI)** powered by `uvloop`. The event loop handles hundreds of concurrent connections on a single OS thread using non-blocking cooperative multitasking:
```text
Event Loop: [Request 1 Arrives] ──▶ Dispatches to Retriever ──▶ Awaits Ollama
            [Request 2 Arrives] ──▶ Checks /api/health (Responds in 1ms)
            [Ollama Finishes]   ──▶ Resumes Request 1 ──▶ Sends HTTP Response
```

#### B. Pydantic Runtime Type Enforcing & JSON Schema Generation
Pydantic parses raw JSON payloads into strict Python types at runtime. If a client sends `"top_k": "five"`, Pydantic generates a structured error response:
```json
{
  "detail": [
    {
      "loc": ["body", "top_k"],
      "msg": "value is not a valid integer",
      "type": "type_error.integer"
    }
  ]
}
```

#### C. Cross-Origin Resource Sharing (CORS)
Web browsers enforce security boundaries prohibiting JavaScript running on `http://localhost:5173` from accessing `http://localhost:8000` unless the server sends explicit `Access-Control-Allow-Origin` pre-flight headers. Our server explicitly authorizes Vite's development origins.

---

## 3. REST API Endpoint Specifications

| Method | Path | Description | Key Parameters / Body |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | System health, Ollama status, chunk/paper counts | None |
| `GET` | `/api/models` | Discovered local models from WSL Ollama | None |
| `GET` | `/api/papers` | Catalog of 35 curated papers | `category`, `search`, `limit` |
| `GET` | `/api/papers/{id}` | Detailed sections & metadata for one paper | `paper_id` in path |
| `POST` | `/api/retrieve` | Fast retrieval inspection without LLM generation | `query`, `top_k`, `mode`, `fusion`, `rerank` |
| `POST` | `/api/query` | End-to-end RAG with citations & timings | `question`, `model`, `mode`, `temperature`, `top_k` |
| `GET` | `/api/benchmark/summary` | Quantitative evaluation metrics across 5 strategies | None |

---

## 4. Verification & Testing
Validated using `tests/test_api_endpoints.py` with `fastapi.testclient.TestClient`. All 7 endpoints passed contract checks, retrieval benchmarks, and live generation.
Interactive visual documentation is accessible at `http://localhost:8000/docs`.
