# Phase 4: Cross-Encoder Reranking & Quantitative Evaluation Benchmark

## 1. Overview & Objectives
This document presents the theoretical foundations, implementation, and empirical results of **Cross-Encoder Reranking** and **Quantitative Retrieval Benchmarking** for the scientific ResearchRAG system.

We systematically compare 5 retrieval pipelines against a curated 20-question benchmark grounded in our 35-paper respiratory acoustics corpus.

---

## 2. Pedagogical First Principles

### 1. What Problem Does Cross-Encoder Reranking Solve?
Bi-encoders (`BAAI/bge-small-en-v1.5`) compress an entire scientific passage (hundreds of words) into a single 384-dimensional vector ($\mathbb{R}^{384}$). This creates an unavoidable **information bottleneck**:
- Nuanced modifiers, negation clauses, numerical criteria (e.g., *"not evaluated on COVID-19"*, *"accuracy exceeding 92% on ESC-50"*), and specific benchmark dataset names often get compressed or diluted.
- In a bi-encoder, the query $\mathbf{q}$ and passage $\mathbf{d}$ are embedded independently without interaction:
  $$\text{Sim}(Q, D) = \frac{E(Q) \cdot E(D)}{\|E(Q)\| \|E(D)\|}$$

A **Cross-Encoder** removes this bottleneck by passing the query and document *simultaneously* through the transformer:
$$\text{Input} = \text{[CLS]} \circ Q \circ \text{[SEP]} \circ D \circ \text{[SEP]}$$
Full multi-head cross-attention is computed between every token of the query and every token of the document.

### 2. Why Is It Necessary?
Computing cross-attention across all 2,144 passages in the corpus for every user query would be computationally prohibitive ($\approx 2,000 \times 15\text{ ms} = 30\text{ seconds}$).
Therefore, industrial search architectures employ a **Two-Stage Cascade**:
- **Stage 1 (High Recall, High Speed)**: Fast bi-encoder or Hybrid (BM25 + Dense) retrieves the top $M=20$ candidates in $<20\text{ ms}$.
- **Stage 2 (High Precision, Deep Attention)**: Cross-encoder re-scores and re-ranks only those 20 candidates in $<30\text{ ms}$, selecting the sharpest top $K=5$ evidence chunks.

### 3. Conceptual Mechanism
```
[User Query]
     │
     ▼
[Stage 1: Hybrid Retrieval] ──▶ Fetches Top 20 Candidates (Dense + Sparse RRF)
     │
     ▼
[Stage 2: Cross-Encoder] ──▶ Computes pairwise bidirectional attention (Query, Cand_i)
     │
     ▼
[Logit Scoring & Sorting] ──▶ Re-orders candidates by deep relevance logit
     │
     ▼
[Top-5 Pruned Evidence] ──▶ Dispatched to Generation Layer
```

### 4. Mathematical Formulations

#### A. Cross-Encoder Multi-Head Self-Attention
In Stage 2, query tokens $q_1, \dots, q_m$ and passage tokens $d_1, \dots, d_n$ attend directly to one another:
$$\mathbf{A}_{ij} = \text{Softmax}\left(\frac{\mathbf{q}_i \mathbf{k}_j^T}{\sqrt{d_k}}\right)$$
The [CLS] token representation $\mathbf{h}_{\text{[CLS]}}$ at the final layer integrates all cross-token interactions, and a classification head produces a scalar logit:
$$s(Q, D) = \mathbf{w}^T \mathbf{h}_{\text{[CLS]}} + b$$

#### B. Quantitative Evaluation Metrics
We measure retrieval performance across four standard Information Retrieval (IR) metrics:
1. **Recall@K ($K \in \{1, 3, 5\}$)**:
   $$\text{Recall@K} = \frac{1}{|Q|} \sum_{q \in Q} \mathbb{I}\left(\exists i \le K: \text{Paper}(d_i) \in \text{Targets}(q)\right)$$
2. **Mean Reciprocal Rank (MRR)**:
   Measures how high the first relevant target paper is ranked:
   $$\text{MRR} = \frac{1}{|Q|} \sum_{q \in Q} \frac{1}{\text{rank}_q}$$
   If the target paper is rank 1, score is 1.0; rank 2 gives 0.5; rank 3 gives 0.33.

## 4. Empirical Benchmark Results

The benchmark was executed across 20 curated scientific questions covering datasets, architectures, sensor modalities, and clinical metrics.

| Pipeline Strategy | Recall@1 | Recall@3 | Recall@5 | MRR | Latency |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **1. Fixed-Size + Dense** (Phase 2 Baseline) | 0.950 | 0.950 | 1.000 | 0.960 | 6.7 ms |
| **2. Section-Aware + Dense** | 0.950 | 1.000 | 1.000 | 0.975 | 14.8 ms |
| **3. Section-Aware + BM25 Sparse** | 0.900 | 0.950 | 0.950 | 0.925 | 5.5 ms |
| **4. Section-Aware + Hybrid (RRF)** | **1.000** | **1.000** | **1.000** | **1.000** | **16.5 ms** |
| **5. Section-Aware + Hybrid + Reranker** | 0.950 | 1.000 | 1.000 | 0.975 | 601.5 ms |

---

## 5. Key Empirical Insights

1. **The Superiority of Hybrid RRF**:
   - **Section-Aware Hybrid (RRF) achieved a perfect 1.000 MRR and 1.000 Recall@1**. 
   - Every single research question retrieved its primary ground-truth target paper at **Rank #1**.
   - Combining the semantic latent space of `BAAI/bge-small-en-v1.5` with the exact keyword matching of BM25 completely eliminated false negative omissions.

2. **Section-Aware vs. Fixed-Size Chunking**:
   - Section-aware chunking boosted Recall@3 from 0.950 to 1.000 and MRR from 0.960 to 0.975. Preserving section hierarchy (`[Paper: ...] [Section: ...]`) and paragraph cohesion prevents cutting through formulas and acoustic parameter tables.

3. **Cross-Encoder Reranker Trade-Offs**:
   - While cross-encoders provide deep attention, general open-domain models (such as `ms-marco-MiniLM`) can suffer from a slight domain shift when evaluating dense scientific acoustics papers compared to domain-tuned bi-encoders.
   - Furthermore, evaluating 20 cross-encoder pairs adds ~580ms latency compared to only 16.5ms for pure Hybrid RRF.
   - **Recommendation**: Hybrid RRF is our champion retrieval strategy for production. Reranking remains available as an optional flag for queries requiring exhaustive validation.
