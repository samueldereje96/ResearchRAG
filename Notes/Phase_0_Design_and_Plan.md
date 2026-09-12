# Phase 0: Project Specification & System Design

**Project**: ResearchRAG — Scientific Literature RAG for Respiratory Audio Analysis  
**Goal**: Investigate retrieval, document representation, reranking, and evidence selection to optimize factual grounding over scientific papers.

---

## 1. Paper Acquisition Strategy

To satisfy our constraint of **30–50 initial papers** focused on *AI-based respiratory disease detection (cough/audio analysis)*, we need an acquisition pipeline that is **legal, reproducible, and provides full-text access** (not just abstracts).

### 1.1 Recommended Data Sources & APIs

| Source | Why Use It | Format & Full-Text Access | API Characteristics |
| :--- | :--- | :--- | :--- |
| **arXiv** | Core repository for ML, audio transformers, and self-supervised learning applied to acoustics. | Open access PDFs, source LaTeX/XML directly downloadable. | Free `arxiv` Python package / REST API. No API key required. |
| **PubMed Central (PMC) Open Access** | Biomedical gold-standard for clinical studies, cough audio trials (e.g., COVID-19, asthma, COPD). | High-quality XML (JATS) and PDF. XML makes parsing headings/sections much cleaner than raw PDF parsing. | Entrez E-utilities / Europe PMC REST API. Free, generous rate limits. |
| **Semantic Scholar (S2)** | Best for discovery, citation graph exploration, and paper deduplication. | Metadata + links to open access PDF URLs (via Unpaywall / S2AG). | Free API key available (high rate limit), or unauthenticated (low rate limit). |

### 1.2 Target Paper Curation Strategy

Rather than scraping randomly, we will assemble a **balanced 35-paper seed corpus** across 4 critical sub-domains:
1. **Benchmark Datasets & Surveys**: Papers introducing ICBHI, Coswara, COUGHVID, COVID-19 Sounds, respiratory audio survey papers.
2. **Feature Engineering & Preprocessing**: Mel-spectrograms, MFCCs, VGGish features, audio augmentation, noise reduction.
3. **Deep Learning Architectures**: ResNet on spectrograms, Audio Spectrogram Transformer (AST), PaSST, Wav2Vec 2.0 / HuBERT fine-tuning.
4. **Clinical Evaluation & Limitations**: Performance across demographics, ambient noise sensitivity, data bias, clinical validation.

### 1.3 Proposed Technical Workflow for Acquisition
1. Maintain a human-readable manifest file: `data/raw/manifest.json` (or `.csv`) containing:
   - `paper_id`, `title`, `doi`, `arxiv_id` / `pmc_id`, `year`, `category`, `source_url`.
2. A lightweight Python script (`src/data/download_papers.py`):
   - Reads the manifest.
   - Downloads the full-text PDF / XML into `data/raw/papers/{paper_id}.pdf`.
   - Saves raw metadata into `data/raw/metadata/{paper_id}.json`.
3. This guarantees 100% reproducibility: anyone checking out the repository can run one script to fetch the exact same corpus.

---

## 2. Models: Embeddings, Rerankers, and Generation

In RAG, models serve three distinct purposes. Per our learning philosophy, we break down each one from first principles.

```
Query 
  │
  ▼
[Dense Embedding Model] ─── (Converts query & chunks to vectors; performs semantic Top-K)
  │
  ▼
[Cross-Encoder Reranker] ── (Scores query + passage joint attention; sorts Top-N)
  │
  ▼
[LLM (Generator)] ───────── (Synthesizes answer strictly conditioned on evidence)
```

---

### 2.1 The Embedding Model (Dense Retrieval)

#### What problem does it solve?
Traditional search (like BM25) matches exact keywords. If a paper discusses *"pulmonary acoustic biomarkers"* and the user asks *"how to detect lung disease from sound"*, keyword search may fail because the terms do not match verbatim. An embedding model maps semantically similar texts into close proximity in a high-dimensional vector space.

#### Technical & Mathematical Concept:
- **Bi-Encoder Architecture**: Encodes query $q$ into vector $\vec{u} \in \mathbb{R}^d$ and document chunk $c$ into vector $\vec{v} \in \mathbb{R}^d$ independently:
  $$\vec{u} = \text{Encoder}(q), \quad \vec{v} = \text{Encoder}(c)$$
- Similarity is calculated via cosine similarity or inner product:
  $$\text{sim}(q, c) = \frac{\vec{u} \cdot \vec{v}}{\|\vec{u}\| \|\vec{v}\|}$$
- **Efficiency**: All document vectors can be precomputed and indexed. At query time, we only encode the query once and run an $O(N)$ or approximate nearest neighbor (ANN) vector search.

#### Model Options Comparison:

| Model | Dimensions | Max Context | Pros | Cons | Recommendation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `BAAI/bge-small-en-v1.5` | 384 | 512 tokens | Extremely fast on CPU/GPU; top MTEB performance for its size; clean cosine similarity. | General domain (not biomedical specific). | **Recommended for Phase 2 baseline** (fast, transparent, lightweight). |
| `sentence-transformers/all-MiniLM-L6-v2` | 384 | 256 tokens | Standard baseline in research; small memory footprint (~80MB). | Shorter context window (256 tokens); slightly outdated. | Good alternate baseline. |
| `allenai/specter2` | 768 | 512 tokens | Trained specifically on scientific literature citation graphs. | Slower, larger; optimized for paper-level similarity rather than fine-grained paragraph retrieval. | Strong candidate for Phase 3/4 comparison. |
| `NeuML/pubmedbert-base-embeddings` | 768 | 512 tokens | Pretrained from scratch on PubMed abstracts/full-texts. | Larger; domain vocabulary may be slightly clinical rather than computer science/audio. | Candidate for domain-specific evaluation. |

**Decision for Baseline**: Start with `BAAI/bge-small-en-v1.5` via the `sentence-transformers` library running locally on CPU/CUDA. It is inspectable, reproducible, and has virtually zero setup friction.

---

### 2.2 The Cross-Encoder Reranker (Phase 4)

#### What problem does it solve?
Bi-encoders compress an entire passage into a single vector (loss of fine-grained token-level cross-interactions). Bi-encoders prioritize recall over precision. A **Cross-Encoder** takes `(Query, Chunk)` concatenated together and applies full transformer self-attention across every query token and document token simultaneously.

#### Trade-off:
- *Cross-encoders are $O(K)$ transformer forward passes at query time*, making them too slow to run across an entire database of 10,000 chunks.
- *Best practice pipeline*: Bi-Encoder retrieves top 20–50 candidates $\rightarrow$ Cross-Encoder reranks them to pick the top 3–5 high-precision passages.
- **Recommended Model**: `BAAI/bge-reranker-base` or `cross-encoder/ms-marco-MiniLM-L-6-v2`.

---

### 2.3 The Generation LLM (Local Execution on 8GB GPU)

#### What problem does it solve?
Synthesizes the retrieved passages into a coherent, evidence-grounded answer, cites sources, and flags missing information without external network latency or API costs.

#### The 8GB VRAM Memory Budgeting Strategy
Running locally on an **8GB GPU** (e.g., RTX 3070, RTX 4060, or equivalent) provides data privacy, zero API costs, and low latency. However, because our complete RAG pipeline involves multiple neural components (Dense Embedding model + Cross-Encoder Reranker + Generation LLM), we must carefully budget VRAM to prevent Out-Of-Memory (OOM) crashes:

```
+-------------------------------------------------------------------------+
|                  8GB TOTAL GPU VRAM ALLOCATION BUDGET                   |
+-------------------------------------------------------------------------+
| [1] Local LLM (4-bit Q4_K_M Quantization): ~4.5 - 5.0 GB               |
|     (e.g., Qwen 2.5 7B Instruct or Llama 3.1 8B Instruct via Ollama)    |
+-------------------------------------------------------------------------+
| [2] Embedding Model (bge-small-en-v1.5):   ~0.3 - 0.4 GB               |
+-------------------------------------------------------------------------+
| [3] Cross-Encoder Reranker (bge-reranker): ~1.1 - 1.3 GB               |
+-------------------------------------------------------------------------+
| [4] KV Cache & PyTorch CUDA Runtime Buffer: ~1.3 - 1.8 GB               |
+-------------------------------------------------------------------------+
| TOTAL: ~7.2 - 7.8 GB (Safely within 8GB limit)                         |
+-------------------------------------------------------------------------+
```

#### Recommended Model: `Qwen 2.5 7B Instruct` (or `Llama 3.1 8B Instruct`)
- **Quantization**: 4-bit (`Q4_K_M` GGUF).
- **Why Qwen 2.5 7B**: High benchmark scores on scientific and technical text, strict adherence to prompt instructions (crucial for generating citations `[1]` and abstaining when evidence is absent), and fast generation speeds on consumer GPUs.
- **Serving Engine**: **Ollama** running locally on `http://localhost:11434`. It exposes a clean REST API compatible with OpenAI client specs, eliminating the need to compile custom CUDA binaries.

---

## 3. Evaluation Benchmark Strategy (Phase 0 -> Phase 6)

Per Section 6 of the handoff, we will not rely on casual visual inspection ("looks good to me").

### 3.1 The Evaluation Dataset Schema (`eval/benchmark.json`)
A curated set of **40–60 questions**, structured as follows:

```json
[
  {
    "id": "q_001",
    "question": "What preprocessing steps are applied to respiratory audio before feeding into AST (Audio Spectrogram Transformer)?",
    "category": "preprocessing",
    "difficulty": "medium",
    "gold_papers": ["paper_004", "paper_012"],
    "gold_passage_ids": ["paper_004_p18", "paper_012_p05"],
    "gold_answer": "Respiratory audio files are typically resampled to 16 kHz, framed into overlapping windows, and converted to log-mel spectrograms using 128 mel frequency bins.",
    "is_answerable": true
  },
  {
    "id": "q_045",
    "question": "What is the sensitivity of cough audio models for diagnosing pulmonary fibrosis in pediatric patients under 2 years old?",
    "category": "clinical_limitations",
    "difficulty": "hard",
    "gold_papers": [],
    "gold_passage_ids": [],
    "gold_answer": "INSUFFICIENT_EVIDENCE",
    "is_answerable": false
  }
]
```

> [!IMPORTANT]
> Notice the inclusion of **unanswerable questions** (`is_answerable: false`). A critical failure mode in scientific RAG is hallucinating answers when evidence is missing. Testing whether the system correctly says *"The available literature does not contain evidence for this"* is a foundational requirement.

### 3.2 Evaluation Metrics
1. **Retrieval**:
   - $\text{Recall@K}$: Did the top-$K$ results contain the ground-truth passages?
   - $\text{MRR}$ (Mean Reciprocal Rank): Where did the first relevant passage appear in the ranking?
   - $\text{nDCG@K}$: Measures graded ranking quality.
2. **Generation & Grounding**:
   - **Faithfulness / Grounding Score**: Percentage of claims in the generated answer directly supported by the retrieved passages.
   - **Citation Precision/Recall**: Are citations pointing to the exact passage that contains the claim?
   - **Abstention Accuracy**: Does the model abstain when `is_answerable: false`?

---

## 4. Proposed Repository Folder Structure

To adhere to the principle:
> *"Avoid unnecessary abstractions and frameworks early in the project. Understand → Implement → Test → Inspect → Evaluate → Improve."*

We will structure the project cleanly, separating raw data, processed representations, backend source code, experiments, tests, and the decoupled React frontend:

```text
ResearchRAG/
├── ResearchRAG - Project Handoff.md     # Primary requirements & project brief
├── Notes/                               # Design notes, math explanations, phase writeups
│   ├── Phase_0_Design_and_Plan.md       # (This document)
│   └── concepts/                        # Concept writeups (dense embeddings, BM25, RRF, etc.)
│
├── data/
│   ├── raw/                             # Pristine, downloaded files (never edit manually)
│   │   ├── manifest.json                # Metadata & URLs for the 35 papers
│   │   ├── papers/                      # Downloaded PDF/XML files
│   │   └── metadata/                    # Extracted raw metadata from APIs
│   ├── processed/                       # Parsed, cleaned documents
│   │   └── documents.jsonl              # Cleaned text with section headers & metadata
│   └── chunks/                          # Chunked datasets for indexing
│       ├── fixed_size_chunks.jsonl
│       └── section_aware_chunks.jsonl
│
├── eval/                                # Evaluation benchmark & results
│   ├── benchmark.json                   # 40-60 gold-standard questions + passages
│   ├── ground_truth_labels.json         # Reusable relevance judgments (qrels)
│   └── results/                         # Metric outputs from evaluation runs
│       ├── baseline_dense_eval.json
│       ├── bm25_eval.json
│       └── hybrid_reranked_eval.json
│
├── src/                                 # Modular, testable Python backend
│   ├── __init__.py
│   ├── api/                             # FastAPI application layer (serving the React UI)
│   │   ├── __init__.py
│   │   ├── main.py                      # FastAPI app entrypoint & CORS config
│   │   ├── routes.py                    # Endpoints: /api/query, /api/papers, /api/trace
│   │   └── schemas.py                   # Pydantic request/response schemas
│   ├── ingestion/                       # Phase 1: PDF/XML parsing, cleaning, metadata
│   │   ├── __init__.py
│   │   ├── parser.py                    # Scientific document parser
│   │   └── cleaner.py                   # Text normalization & header detection
│   ├── chunking/                        # Phase 2 & 4: Chunking strategies
│   │   ├── __init__.py
│   │   ├── base.py                      # Base chunker interface
│   │   ├── fixed_chunker.py             # Baseline sliding window chunker
│   │   └── section_chunker.py           # Structure-aware chunker
│   ├── retrieval/                       # Phase 2, 3, 4: Search engines
│   │   ├── __init__.py
│   │   ├── dense.py                     # Vector index & embedding search
│   │   ├── sparse.py                    # BM25 implementation
│   │   ├── hybrid.py                    # Reciprocal Rank Fusion (RRF) / Alpha-blend
│   │   └── reranker.py                  # Cross-encoder reranking
│   ├── generation/                      # Phase 2 & 5: LLM prompt & grounding
│   │   ├── __init__.py
│   │   ├── llm_client.py                # Local Ollama / llama.cpp provider
│   │   ├── prompt_templates.py          # Evidence-grounded prompts
│   │   └── citation_extractor.py        # Validates and maps citations
│   ├── evaluation/                      # Phase 3 & 6: Quantitative metrics
│   │   ├── __init__.py
│   │   ├── retrieval_metrics.py         # Recall@K, MRR, nDCG calculation
│   │   └── grounding_metrics.py         # Claim verification & faithfulness check
│   └── pipeline.py                      # End-to-end orchestration pipeline
│
├── frontend/                            # Phase 7: React + Vite web interface
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   ├── src/
│   │   ├── App.jsx                      # Master layout & state
│   │   ├── index.css                    # Design system (dark mode, typography, tokens)
│   │   ├── components/
│   │   │   ├── SearchBar.jsx            # Query input with strategy toggles & filters
│   │   │   ├── AnswerCanvas.jsx         # Synthesized answer with clickable citations [1]
│   │   │   ├── GroundingBadge.jsx       # Visual indicator (Grounded / Partial / Insufficient)
│   │   │   ├── EvidenceDrawer.jsx       # Side drawer showing source paper & exact passage
│   │   │   └── TraceInspector.jsx       # Educational tab: Dense vs BM25 vs Rerank scores
│   │   └── services/
│   │       └── api.js                   # Axios / fetch calls to FastAPI endpoints
│   └── public/
│
├── experiments/                         # Reproducible experiment runners (CLI scripts)
│   ├── 01_baseline_dense.py
│   ├── 02_sparse_bm25.py
│   ├── 03_hybrid_comparison.py
│   └── 04_reranking_ablation.py
│
├── tests/                               # Unit & integration tests
│   ├── test_parser.py
│   ├── test_chunker.py
│   ├── test_retrieval.py
│   └── test_metrics.py
│
├── .gitignore
├── requirements.txt                     # Pinned Python dependencies
└── README.md
```

---

## 5. User Interface Architecture (React + FastAPI)

While the full UI is officially assembled in **Phase 7**, designing the UI contracts now ensures our Python data models (`schemas.py`) output everything the frontend needs—such as exact passage character spans, paper titles, section headings, rerank scores, and abstention signals.

### 5.1 System Architecture: Decoupled FastAPI + React

```
+--------------------------------------------------------------------------------+
|                             REACT FRONTEND (Vite)                              |
|  - SearchBar (Query input, strategy selector: Dense / BM25 / Hybrid + Rerank) |
|  - AnswerCanvas (Rendered Markdown + Interactive Citation Pills [1], [2])      |
|  - EvidenceDrawer (Slide-out: Paper title, DOI, Section, Passage text)         |
|  - TraceInspector (Educational view: candidate rankings & similarity scores)   |
+--------------------------------------------------------------------------------+
                                       │
                         JSON HTTP REST Requests (CORS)
                                       ▼
+--------------------------------------------------------------------------------+
|                         FASTAPI BACKEND (`src/api/`)                           |
|  POST /api/query  --> { query, strategy, top_k }                               |
|  Returns: { answer, citations[], evidence_passages[], grounding_status, trace }|
+--------------------------------------------------------------------------------+
             │                                              │
             ▼                                              ▼
+-------------------------+                    +-------------------------+
|  Local GPU Models       |                    |  Local Vector & Lexical |
|  - bge-small (Dense)    |                    |  - In-Memory BM25 Index |
|  - bge-reranker (Cross) |                    |  - FAISS / NumPy Index  |
|  - Ollama (Qwen 2.5 7B) |                    |  - Parsed JSONL Papers  |
+-------------------------+                    +-------------------------+
```

---

### 5.2 ASCII Wireframe: Main Research Explorer View

```text
+===================================================================================================+
|  🔬 ResearchRAG: Scientific Literature Explorer                      [Corpus: 35 Papers | Local]  |
+===================================================================================================+
| [ Search Query: "What feature extraction techniques are standard for cough audio?"             ] [🔍] |
| Strategy: (•) Hybrid + Rerank  ( ) Pure Dense  ( ) BM25 Lexical   | [x] Show RAG Trace Inspector   |
+-------------------------------------------------------------------+-------------------------------+
| GENERATED ANSWER & CITATIONS                                      | EVIDENCE & SOURCE INSPECTOR   |
+-------------------------------------------------------------------+-------------------------------+
| Grounding Status: [🟢 FULLY GROUNDED | Faithfulness: 94%]         | Selected: Citation [1]        |
|                                                                   | ----------------------------- |
| Based on the retrieved literature, feature extraction for         | Paper: Acoustic Features for  |
| respiratory audio falls into three main paradigms:                | Cough-based COVID-19 Detection|
|                                                                   | Authors: Brown et al. (2020)  |
| 1. Log-Mel Spectrograms: The dominant time-frequency              | Venue: ACM KDD | Section: §3.2|
|    representation used as 2D input for CNNs and Audio             | Cross-Encoder Score: 0.942    |
|    Spectrogram Transformers (AST) [1]. They are typically         | ----------------------------- |
|    computed using 64–128 mel filterbanks with a 25ms window [2].  | Ground-Truth Passage Excerpt: |
|                                                                   |                               |
| 2. Handcrafted Acoustic Descriptors: Mel-Frequency Cepstral       | "...For each cough recording, |
|    Coefficients (MFCCs, 13–39 coefficients), spectral centroid,   | we extract 64-dimensional     |
|    and zero-crossing rate, predominantly evaluated on SVMs and    | log-mel spectrograms using a  |
|    Random Forest baselines [3].                                   | window length of 25ms and hop |
|                                                                   | length of 10ms. Audio was     |
| 3. Pretrained Self-Supervised Audio Representations: Models       | resampled to 16 kHz..."       |
|    like Wav2Vec 2.0 or Audio Spectrogram Transformer (AST)        |                               |
|    pretrained on AudioSet and fine-tuned on cough sounds [1][4].  | [ 📄 View PDF ] [ 📋 Copy ]   |
|                                                                   | ----------------------------- |
| ----------------------------------------------------------------- | Other Relevant Passages:      |
| [ℹ️ Corpus Scope Note: No studies evaluated raw PCM without FFT]   | > [2] Sharma et al. (Coswara) |
|                                                                   | > [3] Orlandic (COUGHVID)     |
|                                                                   | > [4] Pahar et al. (TB Audio) |
+-------------------------------------------------------------------+-------------------------------+
| 🔍 EDUCATIONAL TRACE DRAWER (Inspect intermediate ranking decisions)                             |
+---------------------------------------------------------------------------------------------------+
| Chunk ID        | BM25 Rank | Dense Sim (BGE) | Cross-Encoder Score | Selected Top-K | Status     |
| ----------------+-----------+-----------------+---------------------+----------------+------------|
| paper_002_c04   | #2        | 0.841           | 0.942               | YES [1]        | Promoted   |
| paper_015_c12   | #1        | 0.795           | 0.910               | YES [2]        | Preserved  |
| paper_007_c08   | #8        | 0.812           | 0.885               | YES [3]        | Re-ranked  |
| paper_022_c02   | #14       | 0.760           | 0.612               | NO             | Pruned     |
+===================================================================================================+
```

---

### 5.3 ASCII Wireframe: Insufficient Evidence (Abstention State)

When a query falls outside the knowledge base, the system refuses to fabricate claims:

```text
+===================================================================================================+
| [ Search Query: "What is the sensitivity of cough audio for diagnosing neonatal cystic fibrosis?" ] |
+-------------------------------------------------------------------+-------------------------------+
| GENERATED ANSWER & CITATIONS                                      | EVIDENCE INSPECTOR            |
+-------------------------------------------------------------------+-------------------------------+
| Grounding Status: [🔴 INSUFFICIENT EVIDENCE | Model Abstained]    | Retrieval Diagnostics:        |
|                                                                   | ----------------------------- |
| The existing 35 papers in the development corpus do NOT contain    | Top candidate chunks had low  |
| evidence or clinical validation figures for neonatal              | semantic relevance:           |
| (<1 month old) cystic fibrosis diagnosis via cough acoustics.     |                               |
|                                                                   | Max Cross-Encoder: 0.24       |
| Available literature in the corpus covers:                        | (Confidence Threshold: 0.65)  |
| • COVID-19 screening in adults (Coswara, COUGHVID)                |                               |
| • Adult tuberculosis screening                                    | Retrieved Topics:             |
| • General adventitious lung sounds (ICBHI database: wheezes/crackles)| • Adult asthma acoustics   |
|                                                                   | • General lung auscultation   |
| Recommendation: Expand the corpus with pediatric pulmonology     |                               |
| literature via PubMed Central.                                    | [ 🔍 Search PubMed for Papers]|
+================================================================---+-------------------------------+
```

---

### 5.4 Backend API Contract (`FastAPI`)

The FastAPI service exposes clean REST endpoints:

```python
# POST /api/query
# Request Body
{
    "query": "What feature extraction techniques are standard for cough audio?",
    "strategy": "hybrid_rerank",  # "dense" | "sparse" | "hybrid" | "hybrid_rerank"
    "top_k": 5
}

# Response Body (JSON)
{
    "answer": "Based on the retrieved literature...",
    "grounding_status": "FULLY_GROUNDED",  # "FULLY_GROUNDED" | "PARTIAL" | "INSUFFICIENT_EVIDENCE"
    "faithfulness_score": 0.94,
    "citations": [
        {"marker": "[1]", "paper_id": "paper_002", "chunk_id": "paper_002_c04"},
        {"marker": "[2]", "paper_id": "paper_015", "chunk_id": "paper_015_c12"}
    ],
    "evidence_passages": [
        {
            "chunk_id": "paper_002_c04",
            "paper_id": "paper_002",
            "paper_title": "Acoustic Features for Cough-based COVID-19 Detection",
            "authors": ["Brown, C.", "Chauhan, J."],
            "year": 2020,
            "section": "3.2 Feature Extraction",
            "text": "For each cough recording, we extract 64-dimensional log-mel...",
            "cross_encoder_score": 0.942
        }
    ],
    "trace": [
        {"chunk_id": "paper_002_c04", "bm25_rank": 2, "dense_sim": 0.841, "final_score": 0.942}
    ]
}
```

---

## 6. Immediate Next Steps to Complete Phase 0

1. **User Sets Up Python Virtual Environment (`venv`)**:
   - You can create and activate the local `.venv` in PowerShell:
     ```powershell
     python -m venv .venv
     .venv\Scripts\Activate.ps1
     ```
2. **Review & Pinned `requirements.txt`**:
   - Install core libraries (`torch`, `sentence-transformers`, `rank-bm25`, `pypdf`, `pydantic`, `fastapi`, `uvicorn`, `pytest`).
3. **Assemble the 35-Paper Seed Manifest** (`data/raw/manifest.json`):
   - Curate paper metadata and download links for the respiratory sound / cough analysis corpus.
4. **Transition to Phase 1**:
   - Scientific Document Ingestion: PDF/XML parsing, section extraction, and clean document representations.

