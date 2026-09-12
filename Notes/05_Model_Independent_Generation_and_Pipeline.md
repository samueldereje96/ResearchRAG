# Phase 2 Completion: Model-Independent Generation Layer & End-to-End Pipeline

## 1. Overview & Objectives
This document details the architecture, design decisions, mathematical foundations, and implementation of the **Generation Layer** and end-to-end orchestration pipeline for the scientific ResearchRAG system.

Per design requirements, the generation layer is strictly **model-independent**. It dynamically discovers installed local models from Ollama (running inside WSL2 via port forwarding to Windows `localhost:11434`), and supports runtime model switching (e.g. `llama3.1:8b`, `qwen2.5-coder:7b`, `qwen2.5:3b`) without code modifications.

---

## 2. Pedagogical First Principles

### 1. What Problem Does It Solve?
Retrieval provides raw text passages matching a query, but a researcher needs a synthesized, coherent scientific explanation. Direct LLM generation suffers from **parametric hallucination**—the tendency of models to invent plausible-sounding author names, sample sizes, or performance figures from broad pretraining data. The generation layer bridges semantic retrieval to fact-grounded synthesis.

### 2. Why Is It Necessary?
In biomedical and respiratory acoustic research (e.g., diagnosing asthma, COVID-19, COPD, or tuberculosis via cough sounds), accuracy and provenance are critical. The generation layer enforces:
- **Strict Evidence Grounding**: The model is restricted to using information in the retrieved context passages.
- **Explicit Abstention**: If retrieved passages lack sufficient evidence, the model must explicitly state that the literature is insufficient, rather than guessing.
- **Traceable Attribution**: Every factual claim must carry an inline bracketed citation (e.g., `[1]`, `[2]`), directly linking the claim back to the source paper, section title, and page number.

### 3. Conceptual Mechanism
The RAG generation pipeline follows a four-step sequence:
```
[User Query]
     │
     ▼
[Dense Retriever] ──▶ (Top-k Chunks with Metadata & Cosine Scores)
     │
     ▼
[Prompt Builder] ──▶ Formats numbered context [1], [2], ... + Strict System Rules
     │
     ▼
[Ollama Client] ──▶ HTTP POST /api/chat with selected Model (e.g. llama3.1:8b)
     │
     ▼
[Citation Parser] ──▶ Extracts bracketed numbers and maps to Paper ID & Section
     │
     ▼
[Structured RAGResult]
```

### 4. Mathematical and Technical Concepts

#### A. Sampling Temperature and Logit Sharpening
Given logit vector $\mathbf{z} = [z_1, \dots, z_V]$ over vocabulary size $V$, the probability distribution of generating token $w_i$ given prior context is computed via the temperature-scaled softmax:
$$P(w_i \mid w_{<i}) = \frac{\exp(z_i / T)}{\sum_{j=1}^V \exp(z_j / T)}$$

- **High Temperature ($T > 0.7$)**: Flattens the probability distribution, encouraging creative, exploratory, and diverse vocabulary.
- **Low Temperature ($T \in [0.0, 0.2]$)**: Sharpening the distribution toward the greedy $\arg\max$, forcing the model into deterministic, factual reproduction of the provided text. We enforce $T = 0.1$ as our default scientific setting.

#### B. Context Budgeting and Token Conservation
The total context passed to the LLM consists of:
$$\text{Tokens}_{\text{total}} = \text{Tokens}_{\text{system}} + \sum_{k=1}^K \text{Tokens}_{\text{chunk}_k} + \text{Tokens}_{\text{query}} + \text{Tokens}_{\text{gen}}$$

For $K = 5$ retrieved section chunks (~700 characters each):
- Chunks: $\approx 3,500\text{ characters} \approx 875\text{ tokens}$
- System Prompt + Overhead: $\approx 250\text{ tokens}$
- Total Prompt: $\approx 1,125\text{ tokens}$

This consumes only ~14% of an 8,192-token context window, leaving ample headroom for multi-turn dialogue, extended syntheses, or higher Top-$K$.

---

## 3. Architecture & Implementation

### A. Model-Independent Client (`src/generation/ollama_client.py`)
- Interfaces with Ollama's HTTP REST API (`/api/tags` and `/api/chat`).
- `list_models()`: Discovers installed models on the fly.
- `generate()`: Accepts arbitrary model tags per invocation.

### B. Evidence-Grounded Prompting (`src/generation/prompt_templates.py`)
- Employs strict scientific persona with negative constraints against ungrounded extrapolation.
- Encodes chunk metadata into structured reference headers:
  `[n] Paper: <id> | Section: <title> (Page <num>)`

### C. Pipeline Orchestrator (`src/pipeline.py`)
- Combines `DenseRetriever` with `OllamaClient`.
- Implements regex-based citation extraction `\[(\d+)\]` to verify citation validity and attach source metadata.

---

## 4. Verification & Benchmarking
Verified through `tests/test_generation_pipeline.py` evaluating:
1. Dynamic model discovery on WSL Ollama.
2. End-to-end scientific queries with citation grounding.
3. Runtime model switching between `llama3.1:8b` and lightweight `qwen2.5:3b`.
