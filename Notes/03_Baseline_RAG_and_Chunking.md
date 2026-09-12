# Note 03: Document Chunking Strategies & Baseline Representation

**Phase**: Phase 2 — Baseline RAG Pipeline & Document Representation  
**Date**: September 12, 2026  
**Status**: VERIFIED & COMPLETED (Both Chunk Datasets Generated)


---

## 1. What Problem Does Chunking Solve?

Embedding models (like `BAAI/bge-small-en-v1.5` or `all-MiniLM-L6-v2`) have a **maximum context length** (typically 512 tokens, ~350–400 words). If you pass an entire 10-page scientific paper (~6,000 words) to an embedding model:
1. Everything past token 512 is **truncated and completely ignored**.
2. Even if an embedding model could accept 8,000 tokens, compressing an entire paper's diverse findings into a single 384-dimensional vector produces severe **information loss** (averaging out specific acoustic formulas, numbers, and findings).

Chunking breaks documents into focused, semantically coherent retrieval units.

---

## 2. Why Compare Fixed-Size vs. Section-Aware Chunking?

In scientific RAG, the representation of the chunk directly governs retrieval precision and factual grounding:

| Dimension | Strategy 1: Naive Fixed-Size Chunking | Strategy 2: Context & Section-Aware Chunking |
| :--- | :--- | :--- |
| **Boundaries** | Fixed character/token windows (e.g. 600 chars, 60 overlap). Slices text arbitrarily. | Respects section boundaries; chunks within sections; never mixes text from two distinct sections. |
| **Context Provenance** | Zero. The chunk text does not know its paper title or section name. | High. Prepends hierarchical context: `[Paper: Title] [Section: Parent > Sub]`. |
| **Sentence Integrity** | Can slice a sentence or mathematical formula directly in half. | Chunks along natural paragraph/sentence breaks within the section. |
| **Role in Project** | **Baseline comparison**: The simple benchmark we seek to outperform. | **Optimized representation**: Maximizes factual grounding and citation precision. |

---

## 3. Mathematical & Technical Concepts of Chunking

### 3.1 Window Stride and Overlap
In fixed-size sliding window chunking with window size $W$ and overlap $O$:
$$\text{Stride} = W - O$$
The $i$-th chunk starts at character index:
$$\text{start}_i = i \times (W - O), \quad \text{end}_i = \text{start}_i + W$$
- **Why overlap is necessary**: Prevents critical phrases from being split across the boundary where half the phrase is in Chunk $i$ and half in Chunk $i+1$.

### 3.2 Context Injection (Prepending Hierarchical Metadata)
When embedding models compute dense vector representations:
$$\vec{v} = \text{Encoder}(\text{chunk\_text})$$
If $\text{chunk\_text}$ begins with:
`[Paper: AST: Audio Spectrogram Transformer] [Section: 2.1 Model Architecture]`
the transformer's self-attention mechanism distributes attention across both the metadata tokens and the body tokens. The resulting 384-dimensional embedding vector is grounded in the paper's topic, dramatically increasing cosine similarity when users query for that paper or topic.

---

## 4. Chunk Data Schema

Every chunk in `data/chunks/*.jsonl` will conform to the following Pydantic model:

```json
{
  "chunk_id": "ast_gong_2021_sec03_c00",
  "paper_id": "ast_gong_2021",
  "paper_title": "AST: Audio Spectrogram Transformer",
  "section_id": "sec_03",
  "section_heading": "2. Audio Spectrogram Transformer > 2.1. Model Architecture",
  "text": "Figure 1 illustrates the proposed Audio Spectrogram Transformer...",
  "char_count": 520,
  "chunk_index": 0,
  "strategy": "fixed_size | section_aware"
}
```

---

## 5. Implementation Summary

1. **`src/chunking/base.py`**: Defined canonical `Chunk` schema and `BaseChunker` ABC.
2. **`src/chunking/fixed_chunker.py`**: Sliding window (600 chars, 60 overlap) naive baseline.
3. **`src/chunking/section_chunker.py`**: Structure-aware chunker that respects paragraph/sentence boundaries within sections and injects hierarchical metadata prefixes.
4. **`src/chunking/run_chunking.py`**: Batch generator producing both datasets and computing comparative metrics.

---

## 6. Execution Results & Empirical Comparison

Both chunk datasets were generated across the full 35-paper corpus:

```text
=====================================================================================
=== CHUNKING STRATEGY COMPARISON ===
=====================================================================================
| Strategy                  | Total Chunks | Avg Chars      | Min Chars  | Max Chars  |
|---------------------------|--------------|----------------|------------|------------|
| Fixed-Size (Baseline)     | 3749         | 596.5          | 18         | 600        |
| Section-Aware (Context)   | 3042         | 710.3          | 123        | 2408       |
=====================================================================================
```

### 6.1 Inspecting the Failure Mode of Fixed-Size Chunking
Consider chunk `ast_gong_2021_fix_010` from `data/chunks/fixed_size_chunks.jsonl`:
```text
gth audio inputs. In addition, we propose an approach to transfer knowledge from Ima-
geNet pretrained ViT to AST. We also conduct extensive experiments to show the design choice of AST on audio tasks.

2. Audio Spectrogram Transformer > 2.1. Model Architecture
Figure 1 illustrates the proposed Audio Spectrogram Transformer (AST) architecture. Firs...
```
* **Failure**:
  - The chunk starts in the middle of a cut word (`gth audio inputs`).
  - It awkwardly stitches the end of Section 1 (Introduction) with the heading of Section 2.1.
  - When searched, half the tokens are about ImageNet transfer learning and half are about the AST architecture diagram.

### 6.2 The Section-Aware Context Chunk
Now consider chunk `ast_gong_2021_sec_03_c010` from `data/chunks/section_aware_chunks.jsonl`:
```text
[Paper: AST: Audio Spectrogram Transformer (2021)] [Section: 2. Audio Spectrogram Transformer > 2.1. Model Architecture]
Figure 1 illustrates the proposed Audio Spectrogram Transformer (AST) architecture. First, the input audio waveform of t
seconds is converted into a sequence of 128-dimensional log
Mel filterbank (fbank) features computed with a 25ms Hamming window every 10ms...
```
* **Key Advantages**:
  - Starts cleanly on a paragraph boundary.
  - Contains explicit semantic anchor tokens: `"AST: Audio Spectrogram Transformer"`, `"Model Architecture"`.
  - Stored with typed metadata attributes (`paper_title`, `section_id`, `section_heading`) enabling structured filtering and citation attribution.

---

## 7. Next Step: Dense Vector Indexing (`bge-small-en-v1.5`)

Now that we have both datasets (`data/chunks/fixed_size_chunks.jsonl` and `data/chunks/section_aware_chunks.jsonl`):
1. Embed the baseline fixed chunks using `BAAI/bge-small-en-v1.5` (`384` dimensions).
2. Store the vectors in a clean NumPy matrix (`data/indices/fixed_dense_index.npy`).
3. Build the cosine similarity retriever (`src/retrieval/dense.py`) using pure NumPy dot product.
4. Test retrieval queries against the index.

