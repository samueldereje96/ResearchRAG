# Phase 3: Sparse Lexical Retrieval & Hybrid Search Fusion

## 1. Overview & Objectives
This document details the theory, mathematical formulation, implementation, and empirical validation of **Sparse Lexical Retrieval (BM25 Okapi)** and **Hybrid Search Fusion (Dense + Lexical)** for our scientific literature RAG system.

---

## 2. Pedagogical First Principles

### 1. What Problem Does It Solve?
While dense vector embeddings (`BAAI/bge-small-en-v1.5`) excel at mapping semantic concepts to nearby coordinates in latent space, they have a critical blindspot: **exact terminology and acronyms**.
In biomedical research on respiratory acoustics, queries frequently target:
- Exact acronyms: `ICBHI 2017`, `AST`, `MFCC`, `Spectrogram`, `SpecAugment`.
- Benchmark dataset names: `Coswara`, `COUGHVID`, `KAUH`.
- Quantitative targets: `85.4%`, `0.89 AUC`.

Dense embeddings often return passages about general audio processing that do not contain the specific benchmark or model requested. Conversely, pure keyword search fails when queries use synonyms or rephrase concepts without exact author terminology.

### 2. Why Is It Necessary?
Real-world scientific research queries almost always merge **abstract conceptual intent** (*"How is sound represented in deep architectures?"*) with **exact technical entities** (*"in the AST model on AudioSet"*). 

Hybrid retrieval combines the best of both worlds:
- **Dense Retrieval**: Guarantees high semantic recall across paraphrases.
- **Sparse BM25**: Guarantees high precision on exact keywords, numbers, and medical terms.

### 3. Conceptual Mechanism
1. The user query is issued simultaneously to both the `DenseRetriever` and the `BM25Retriever`.
2. Each retriever produces an independent candidate ranking of passages.
3. The **Fusion Layer** synthesizes the two candidate lists into a unified ranking using either:
   - **Reciprocal Rank Fusion (RRF)**: Scale-invariant rank summation.
   - **Convex Linear Score Fusion**: Min-max normalized linear score combination.
4. Top-$K$ fused passages are passed to the prompt assembler.

---

## 4. Mathematical Foundations

### A. BM25 Okapi Scoring
For query $Q = \{q_1, q_2, \dots, q_n\}$ and document $D$:
$$\text{Score}_{\text{BM25}}(D, Q) = \sum_{i=1}^n \text{IDF}(q_i) \cdot \frac{f(q_i, D) \cdot (k_1 + 1)}{f(q_i, D) + k_1 \cdot \left(1 - b + b \cdot \frac{|D|}{\text{avgdl}}\right)}$$

Where:
- $\text{IDF}(q_i) = \ln\left(\frac{N - n(q_i) + 0.5}{n(q_i) + 0.5} + 1\right)$: Inverse Document Frequency. Rare terms (e.g. `Coswara`) receive high weights; universal words (e.g. `sound`) receive low weights.
- $f(q_i, D)$: Raw occurrence count of token $q_i$ in chunk $D$.
- $k_1 = 1.5$: Term frequency saturation parameter. Ensures 10 occurrences of a word do not provide 10 times the score of 1 occurrence.
- $b = 0.75$: Document length penalization. Normalizes chunk length $|D|$ against corpus average $\text{avgdl}$, preventing long sections from dominating purely by length.

### B. Reciprocal Rank Fusion (RRF)
Raw dense cosine scores ($\in [-1, 1]$) and BM25 scores ($\in [0, \infty)$) cannot be directly added because their distributions and scales are entirely different. RRF solves this by operating purely on ordinal ranks:
$$\text{RRF}(d) = \sum_{m \in \{\text{dense}, \text{sparse}\}} \frac{1}{k_{\text{rrf}} + r_m(d)}$$

- $r_m(d)$ is the 1-based rank of document $d$ in system $m$.
- $k_{\text{rrf}} = 60$ is the Cormack smoothing constant. It dampens the disproportionate impact of rank 1 vs rank 2 while still rewarding items ranked highly in both lists.

### C. Normalized Linear $\alpha$-Score Fusion
When calibrated score confidence is desired, both candidate lists are normalized to $[0, 1]$ via min-max scaling before linear combination:
$$\tilde{S}(d) = \frac{S(d) - \min(S)}{\max(S) - \min(S)}$$
$$S_{\text{hybrid}}(d) = \alpha \cdot \tilde{S}_{\text{dense}}(d) + (1 - \alpha) \cdot \tilde{S}_{\text{sparse}}(d)$$
With $\alpha = 0.6$, the system places 60% emphasis on semantic embeddings and 40% on exact keywords.

---

## 5. Architectural Implementation
- `src/retrieval/sparse.py`: `BM25Indexer` and `BM25Retriever`.
- `src/retrieval/hybrid.py`: `HybridRetriever` with both RRF and weighted fusion.
- `src/pipeline.py`: Supports `mode="dense" | "sparse" | "hybrid"`.
