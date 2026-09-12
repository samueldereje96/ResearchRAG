## 1. Project Overview

We are building a research-oriented Retrieval-Augmented Generation (RAG) system for scientific literature.

The goal is NOT simply to build a chatbot over PDFs.

The project should investigate how retrieval, document representation, reranking, and evidence selection affect the quality and grounding of answers generated from scientific literature.

Initial domain:

**AI-based respiratory disease detection, particularly cough and respiratory audio analysis.**

The system should eventually allow a researcher to ask questions about a collection of scientific papers and receive:

* an evidence-grounded answer
* citations to relevant papers
* the relevant source passages
* an indication when the available evidence is insufficient

---

## 2. Main Research Question

Primary research question:

> How can retrieval and evidence-selection strategies be optimized to improve the factual grounding of RAG systems over scientific literature?

Potential subquestions:

1. Does hybrid retrieval outperform purely dense retrieval for scientific literature?
2. How does scientific-document chunking affect retrieval quality?
3. Does reranking improve the quality of retrieved evidence?
4. Does improved retrieval quality translate into better grounded answers?
5. How frequently does the generation stage produce unsupported claims despite having relevant evidence?

These questions may be refined during Phase 0.

---

# 3. Important Learning Constraint

I am using this project to learn RAG and AI engineering, not merely to produce an application.

Therefore:

**Do not implement large sections of the project without explanation.**

Before introducing a major component, explain:

1. What problem does it solve?
2. Why is it necessary?
3. What is happening conceptually?
4. What are the relevant mathematical/technical ideas?
5. What alternatives exist?
6. Why are we choosing this particular approach?

Then implement the smallest useful version.

Avoid unnecessary abstractions and frameworks early in the project.

I should understand the implementation before moving on.

---

# 4. Development Philosophy

Use the following progression:

Understand → Implement → Test → Inspect → Evaluate → Improve

Do not begin with an elaborate production architecture.

We want to establish a simple baseline first and progressively add complexity.

In particular, avoid immediately introducing:

* agents
* GraphRAG
* multi-agent systems
* autonomous research agents
* multimodal RAG
* complex orchestration frameworks
* unnecessary cloud services

These may be considered later as extensions.

---

# 5. Initial Corpus

Do NOT begin with hundreds or thousands of papers.

Start with approximately:

**30–50 papers**

This is the development corpus.

Once the ingestion and baseline RAG pipeline works reliably, expand to approximately:

**150–250 papers**

for the main experiments.

An eventual corpus of approximately 300–500 papers is optional if it becomes useful for scale experiments.

The initial corpus should focus on:

* cough-based disease detection
* respiratory sound classification
* respiratory audio datasets
* deep learning for respiratory audio
* transformer/audio transformer approaches
* self-supervised learning for audio
* respiratory disease classification

Prefer legally accessible full-text papers.

Potential sources include:

* PubMed Central
* arXiv
* OpenAlex
* Semantic Scholar for discovery/metadata

---

# 6. Evaluation Dataset

The papers themselves are NOT the only dataset we need.

We need a separate retrieval/QA evaluation benchmark.

Initial target:

**40–60 research questions**

Questions should be answerable from the corpus and should have identifiable supporting evidence.

Example:

> What datasets have been used for cough-based respiratory disease classification?

Another:

> What preprocessing techniques are commonly applied to respiratory audio?

Another:

> Which studies use transformer-based models for respiratory audio classification?

Another:

> What limitations have researchers reported regarding cough-based COVID-19 detection?

For each evaluation question, ideally record:

* question
* expected relevant paper(s)
* relevant passage(s)
* answer/reference information
* difficulty/category

This benchmark will allow us to quantitatively evaluate retrieval rather than relying only on subjective chatbot quality.

---

# 7. Project Phases

## Phase 0 — Problem Definition and Research Design

Before coding:

* refine research question
* define system scope
* define corpus
* determine paper acquisition strategy
* define evaluation questions
* define metrics
* define baseline and experimental comparisons
* establish project repository structure

Deliverable:

A project specification and experimental plan.

---

## Phase 1 — Scientific Document Pipeline

Build the document ingestion pipeline.

Concepts to learn:

* PDF parsing
* scientific-document structure
* metadata
* sections
* paragraphs
* tables/figures
* document cleaning
* text normalization

Pipeline:

PDF
→ extraction
→ cleaning
→ metadata
→ section structure
→ internal document representation

Preserve metadata such as:

* title
* authors
* year
* venue
* DOI
* page
* section

Deliverable:

A reproducible scientific-document ingestion pipeline.

---

## Phase 2 — Baseline RAG

Build the simplest useful RAG system.

Pipeline:

Documents
→ chunks
→ embeddings
→ vector index
→ top-k retrieval
→ LLM
→ answer

This is the baseline.

Do not optimize it yet.

The purpose is to establish something measurable that later approaches can outperform.

---

## Phase 3 — Retrieval Experiments

Compare retrieval strategies.

At minimum:

### Dense retrieval

Semantic embedding similarity.

### Sparse retrieval

BM25 or equivalent lexical retrieval.

### Hybrid retrieval

Combination of sparse and dense retrieval.

Evaluate using metrics such as:

* Recall@K
* Precision@K
* MRR
* nDCG

The goal is to answer:

> Which retrieval strategy retrieves the evidence we actually need?

---

## Phase 4 — Chunking and Reranking

Investigate document representation.

Compare approaches such as:

* fixed-size chunks
* paragraph-based chunks
* section-aware chunks
* semantic chunks, if justified

Then investigate reranking.

Basic pipeline:

Query
→ retrieve top 20
→ reranker
→ select top 5
→ LLM

Compare:

* dense retrieval
* dense + reranking
* hybrid retrieval
* hybrid + reranking

Measure the effect quantitatively.

---

## Phase 5 — Evidence-Grounded Generation

Improve the generation layer.

The system should:

* answer using retrieved evidence
* cite sources
* expose supporting passages
* avoid unsupported claims
* explicitly state when evidence is insufficient

Investigate the relationship between:

retrieval quality
→ evidence quality
→ answer quality
→ grounding

Important principle:

**Better retrieval does not automatically guarantee better generation.**

---

## Phase 6 — Evaluation

Evaluate three different components independently.

### Retrieval

Did we retrieve the correct evidence?

Metrics:

* Recall@K
* MRR
* nDCG

### Answer quality

Is the generated answer:

* correct?
* relevant?
* complete?

### Grounding

Are the generated claims supported by the retrieved evidence?

We should avoid evaluating the entire system only with vague "looks good" judgments.

---

## Phase 7 — Final Application

Only after the experimental work is complete should we build the polished interface.

Potential UI:

Research question
→ grounded answer
→ citations
→ supporting passages
→ paper metadata

The interface is not the primary research contribution.

---

# 8. Suggested High-Level Architecture

Initial architecture:

User Query
↓
Query Processing
↓
Retriever
├── Dense retrieval
├── Sparse retrieval
└── Metadata filtering
↓
Candidate Documents
↓
Reranker
↓
Evidence Selection
↓
LLM
↓
Grounded Answer
├── Claims
├── Citations
└── Source Passages

The architecture should evolve as we learn.

---

# 9. Technology Philosophy

Do not choose frameworks simply because they are popular.

For each major dependency, understand:

* what it does
* what problem it solves
* what abstraction it provides
* whether we actually need it

Early implementations should prefer transparent components over excessive framework abstraction.

Possible technologies can include:

* Python
* PyTorch
* Hugging Face
* sentence-transformers
* a vector database/index
* BM25
* cross-encoder rerankers
* an LLM API or local model

The exact stack should be selected during Phase 0 rather than assumed now.

---

# 10. Expected Final Outcome

The final project should demonstrate competence in:

### Information Retrieval

* sparse retrieval
* dense retrieval
* hybrid retrieval
* ranking
* reranking
* retrieval metrics

### NLP / LLM Systems

* embeddings
* context construction
* RAG
* grounding
* citation generation

### ML Engineering

* data pipelines
* evaluation
* experimentation
* reproducibility
* error analysis

### Research

* controlled experiments
* hypotheses
* baselines
* quantitative evaluation
* ablation studies
* analysis of failure cases

---

# 11. Important Rule

Do not optimize for "building the coolest RAG."

Optimize for:

> **Understanding why each component exists and measuring whether it actually improves the system.**

The project should leave me able to explain the complete RAG pipeline from first principles, rather than merely knowing how to call a RAG framework.
