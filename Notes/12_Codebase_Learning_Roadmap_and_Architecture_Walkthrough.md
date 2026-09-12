# Note 12: Codebase Learning Roadmap & Line-by-Line Walkthrough

This document serves as the official, step-by-step learning guide for navigating the **ResearchRAG** codebase. It follows the exact chronological **dataflow** of the system: from raw scientific PDFs to text chunks, vector & lexical indexing, hybrid reciprocal rank fusion, prompt engineering, generation, FastAPI backend, and the React WebUI.

---

## 1. System Architecture & Dataflow Overview

```mermaid
graph TD
    A["1. Ingestion (data/parsed_papers/)"] --> B["2. Section-Aware Chunking (src/chunking/)"]
    B --> C["3. Dense Vector Index (src/retrieval/dense.py)"]
    B --> D["4. Sparse BM25 Index (src/retrieval/sparse.py)"]
    C --> E["5. Hybrid RRF Fusion (src/retrieval/hybrid.py)"]
    D --> E
    E --> F["6. Prompt Synthesis (src/generation/)"]
    F --> G["7. Pipeline Orchestrator (src/pipeline.py)"]
    G --> H["8. REST API Layer (src/api/main.py)"]
    H --> I["9. React WebUI (frontend/src/)"]
```

---

## 2. Recommended Walkthrough Order

### Phase 1: Chunking & Section Awareness
*Goal: Understand how 35 raw scientific papers were split into semantically coherent passages without cutting equations, tables, or sentences.*

1. **[src/chunking/base.py](file:///c:/Users/SamDerTad/Desktop/Projects/ResearchRAG/src/chunking/base.py)**:
   - Study the `Chunk` dataclass (`chunk_id`, `paper_id`, `text`, `metadata`, `section_title`, `page`).
   - Understand the **Contextual Chunk** pattern: each chunk prepends `[Paper: Title] [Section: Header]` to preserve origin metadata during dense vector similarity search.
2. **[src/chunking/fixed_chunker.py](file:///c:/Users/SamDerTad/Desktop/Projects/ResearchRAG/src/chunking/fixed_chunker.py)**:
   - Study the baseline naive chunker (500 tokens, 50 token overlap).
3. **[src/chunking/section_chunker.py](file:///c:/Users/SamDerTad/Desktop/Projects/ResearchRAG/src/chunking/section_chunker.py)** *(The Champion)*:
   - Study `chunk_paper()`: parses markdown section headers (`## 1. Introduction`, `## 2. Methodology`, etc.).
   - Packs sentences up to the token budget within the current section.
   - **Crucial Rule**: It **never crosses section boundaries**, eliminating split-boundary context truncation of clinical formulas and metrics.
   - **Accompanying Note**: Read **[Notes/03_Baseline_RAG_and_Chunking.md](file:///c:/Users/SamDerTad/Desktop/Projects/ResearchRAG/Notes/03_Baseline_RAG_and_Chunking.md)**.

---

### Phase 2: Dense Semantic Vector Retrieval
*Goal: Understand how deep neural embeddings capture abstract scientific concepts (e.g., "acoustic time-frequency representation").*

1. **[src/retrieval/dense.py](file:///c:/Users/SamDerTad/Desktop/Projects/ResearchRAG/src/retrieval/dense.py)**:
   - Look at `DenseRetriever`:
     - Embedding Model: `BAAI/bge-small-en-v1.5` (384 dimensions).
     - FAISS Index: `faiss.IndexFlatIP` (Inner Product).
     - Examine line 73: `faiss.normalize_L2(embeddings)`. Performing Inner Product search on L2-normalized unit vectors is mathematically identical to **Cosine Similarity**, but executes orders of magnitude faster in hardware.
   - **Accompanying Note**: Read **[Notes/04_Dense_Vector_Retrieval.md](file:///c:/Users/SamDerTad/Desktop/Projects/ResearchRAG/Notes/04_Dense_Vector_Retrieval.md)**.

---

### Phase 3: Sparse Lexical Retrieval (BM25)
*Goal: Understand why dense retrieval alone blurs exact nomenclature (e.g., "Coswara", "128-dim", "ResNet-50") and how BM25 solves it.*

1. **[src/retrieval/sparse.py](file:///c:/Users/SamDerTad/Desktop/Projects/ResearchRAG/src/retrieval/sparse.py)**:
   - Look at `tokenize()`: uses regex `\b[a-zA-Z0-9_\-\.]+\b` to preserve clinical terms with hyphens (e.g., `COVID-19`, `AUC-ROC`).
   - Examine `BM25Okapi`: $k_1=1.5$ (term frequency saturation) and $b=0.75$ (document length penalization).
   - Look at `search()`: returns exact token-matched passages in sub-millisecond time.
   - **Accompanying Note**: Read **[Notes/06_Sparse_and_Hybrid_Retrieval.md](file:///c:/Users/SamDerTad/Desktop/Projects/ResearchRAG/Notes/06_Sparse_and_Hybrid_Retrieval.md)**.

---

### Phase 4: Hybrid Fusion (RRF) & Cross-Encoder Reranker
*Goal: Understand how two completely different score distributions are merged without scale distortion.*

1. **[src/retrieval/hybrid.py](file:///c:/Users/SamDerTad/Desktop/Projects/ResearchRAG/src/retrieval/hybrid.py)**:
   - Compare `weighted_score_fusion()` vs. `reciprocal_rank_fusion()`:
   - Study the Reciprocal Rank Fusion formula:
     $$\text{RRF\_Score}(d) = \sum_{m \in \{\text{dense}, \text{sparse}\}} \frac{1}{k + \text{rank}_m(d)} \quad (k=60)$$
   - Notice why RRF is immune to calibration errors between cosine scores ($[0, 1]$) and BM25 scores ($[0, 40]$).
2. **[src/retrieval/reranker.py](file:///c:/Users/SamDerTad/Desktop/Projects/ResearchRAG/src/retrieval/reranker.py)**:
   - Uses `cross-encoder/ms-marco-MiniLM-L-6-v2`.
   - **Accompanying Notes**: Read **[Notes/06_Sparse_and_Hybrid_Retrieval.md](file:///c:/Users/SamDerTad/Desktop/Projects/ResearchRAG/Notes/06_Sparse_and_Hybrid_Retrieval.md)** and **[Notes/07_Reranking_and_Evaluation_Benchmark.md](file:///c:/Users/SamDerTad/Desktop/Projects/ResearchRAG/Notes/07_Reranking_and_Evaluation_Benchmark.md)** (explains why RRF achieved 1.000 MRR in 16.5ms while the cross-encoder added ~580ms latency).

---

### Phase 5: Generation & Context Synthesis
*Goal: Understand how the prompt is structured to enforce zero-hallucination and grounded inline citations.*

1. **[src/generation/prompt_templates.py](file:///c:/Users/SamDerTad/Desktop/Projects/ResearchRAG/src/generation/prompt_templates.py)**:
   - Look at `SCIENTIFIC_QA_SYSTEM_PROMPT`: instructs the LLM to write like a senior clinical ML researcher, structure its take, and append citation brackets `[1]`, `[2]`.
2. **[src/generation/ollama_client.py](file:///c:/Users/SamDerTad/Desktop/Projects/ResearchRAG/src/generation/ollama_client.py)**:
   - Look at `generate()` and `chat()`: notice `options: {"num_ctx": 65536}` which instructs Ollama to allocate a full 64k token context window instead of truncating at 2k/4k.
   - **Accompanying Note**: Read **[Notes/05_Model_Independent_Generation_and_Pipeline.md](file:///c:/Users/SamDerTad/Desktop/Projects/ResearchRAG/Notes/05_Model_Independent_Generation_and_Pipeline.md)**.

---

### Phase 6: The Pipeline Orchestrator
*Goal: See all components work together in a single callable class.*

1. **[src/pipeline.py](file:///c:/Users/SamDerTad/Desktop/Projects/ResearchRAG/src/pipeline.py)**:
   - Look at `RAGPipeline.query()`:
     1. Encodes query & runs hybrid retrieval (or dense/sparse depending on config).
     2. Formats retrieved chunks into numbered evidence blocks `[Passage 1]`, `[Passage 2]`.
     3. Calls the LLM to generate the grounded synthesis.
     4. Maps citation indices `[1]` back to metadata (`paper_id`, `section`, `exact text`, `arxiv_id`).
     5. Returns `RAGResponse`.

---

### Phase 7: Backend FastAPI Layer
*Goal: See how the pipeline is exposed over HTTP.*

1. **[src/api/schemas.py](file:///c:/Users/SamDerTad/Desktop/Projects/ResearchRAG/src/api/schemas.py)**:
   - Pydantic models for `QueryRequest`, `QueryResponse`, `ChatTitleRequest`, `BenchmarkSummaryResponse`.
2. **[src/api/main.py](file:///c:/Users/SamDerTad/Desktop/Projects/ResearchRAG/src/api/main.py)**:
   - Key endpoints:
     - `POST /api/query`: Runs the RAG pipeline.
     - `POST /api/chat/title`: Lightweight async title generation.
     - `GET /api/papers`: Returns all 35 cataloged literature papers.
     - `GET /api/benchmark/summary`: Returns champion metrics and all 20 ground-truth test items.
   - **Accompanying Note**: Read **[Notes/08_FastAPI_Backend_and_REST_Endpoints.md](file:///c:/Users/SamDerTad/Desktop/Projects/ResearchRAG/Notes/08_FastAPI_Backend_and_REST_Endpoints.md)**.

---

### Phase 8: Frontend WebUI Architecture
*Goal: See how the React frontend interacts with the API without standard markdown bloat or breaking citation click events.*

1. **[frontend/src/api/client.js](file:///c:/Users/SamDerTad/Desktop/Projects/ResearchRAG/frontend/src/api/client.js)**:
   - Minimalist Fetch client calling the FastAPI endpoints.
2. **[frontend/src/App.jsx](file:///c:/Users/SamDerTad/Desktop/Projects/ResearchRAG/frontend/src/App.jsx)**:
   - Main state controller: manages active tabs (`chat`, `papers`, `collections`, `benchmarks`, `ground_truth`), sessions, and active evidence drawer.
3. **[frontend/src/components/chat/MessageItem.jsx](file:///c:/Users/SamDerTad/Desktop/Projects/ResearchRAG/frontend/src/components/chat/MessageItem.jsx)**:
   - Study `renderInlineFormatting()`: transforms `**bold**`, `### headers`, and `[1]` citation markers directly into native React elements with interactive `onClick` handlers.
4. **[frontend/src/components/evidence/EvidenceDrawer.jsx](file:///c:/Users/SamDerTad/Desktop/Projects/ResearchRAG/frontend/src/components/evidence/EvidenceDrawer.jsx)**:
   - Inspects the exact retrieved passage, paper title, and section title.
5. **[frontend/src/components/benchmarks/GroundTruthPage.jsx](file:///c:/Users/SamDerTad/Desktop/Projects/ResearchRAG/frontend/src/components/benchmarks/GroundTruthPage.jsx)**:
   - The dedicated 20-question ground-truth evaluation explorer.
6. **Accompanying Documentation**:
   - **[Notes/10_Markdown_Rendering_and_UI_Mechanisms.md](file:///c:/Users/SamDerTad/Desktop/Projects/ResearchRAG/Notes/10_Markdown_Rendering_and_UI_Mechanisms.md)**
   - **[Notes/11_UI_and_Pipeline_Refinements_Master_Guide.md](file:///c:/Users/SamDerTad/Desktop/Projects/ResearchRAG/Notes/11_UI_and_Pipeline_Refinements_Master_Guide.md)**

---

## 3. Quick Reference: Key Files by Layer

| Layer | Primary Source File | What It Does |
| :--- | :--- | :--- |
| **Ingestion** | `src/ingestion/extract_text.py` | Converts scientific PDFs into clean Markdown |
| **Chunking** | `src/chunking/section_chunker.py` | Section-bounded semantic chunking |
| **Dense Vector** | `src/retrieval/dense.py` | BGE-small embeddings with FAISS Inner Product |
| **Sparse Lexical**| `src/retrieval/sparse.py` | BM25Okapi lexical matching with regex tokens |
| **Hybrid Fusion** | `src/retrieval/hybrid.py` | Reciprocal Rank Fusion ($k=60$) |
| **Reranking** | `src/retrieval/reranker.py` | Cross-encoder MiniLM reranking |
| **Prompts** | `src/generation/prompt_templates.py` | Strict scientific grounding system prompt |
| **LLM Client** | `src/generation/ollama_client.py` | Ollama client with 64k `num_ctx` window |
| **Orchestrator** | `src/pipeline.py` | End-to-end retrieval, generation & citation mapping |
| **Backend API** | `src/api/main.py` | FastAPI REST endpoints |
| **Frontend UI** | `frontend/src/App.jsx` | React workstation interface |
