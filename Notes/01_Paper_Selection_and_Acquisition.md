# Note 01: Paper Selection and Acquisition

**Date**: September 12, 2026  
**Status**: PILOT BATCH VERIFIED & COMPLETED (8/8 Papers Acquired)

---

## 1. What We Decided & Why

### The Strategy: Curated Manifest + Automated Fetcher
Instead of using a random crawler or manually downloading papers through a browser:
- We agreed on a **Curated Manifest** (`data/raw/manifest.json`) that explicitly defines our target papers, their unique canonical IDs, metadata, and direct open-access PDF links (arXiv, Europe PMC / Nature Scientific Data).
- We agreed to **start with a small pilot batch of 8 landmark papers** across our 4 target sub-domains to test the ingestion pipeline, verify PDF integrity, and inspect file representations before expanding to the full 35-paper corpus.

### Why this Approach?
1. **Quality Control**: Avoids noisy preprints, ensuring every paper is relevant to cough and respiratory sound analysis.
2. **Reproducibility**: Any researcher can clone the repo and run `python -m src.data.download_papers` to get the identical raw corpus.
3. **Ground-Truth Traceability**: Each paper will have a fixed `paper_id` (e.g., `coswara_sharma_2020`, `ast_gong_2021`) used consistently across chunking, vector indexing, evaluation questions, and UI citations.

---

## 2. Target Sub-Domain Distribution (Pilot Batch of 8 Papers)

| Category | Target Focus | Selected Pilot Paper | Canonical ID | File Size |
| :--- | :--- | :--- | :--- | :--- |
| **Datasets & Benchmarks** | Crowdsourced cough audio for respiratory disease | *Coswara: A Database of Breathing, Cough, and Speech Sounds for Diagnosing COVID-19* (Sharma et al.) | `coswara_sharma_2020` | 1.02 MB |
| **Datasets & Benchmarks** | Large-scale validated cough acoustics | *The COUGHVID crowdsourcing dataset* (Orlandic et al., Nature Sci Data / arXiv) | `coughvid_orlandic_2021` | 0.39 MB |
| **Datasets & Features** | Early acoustic detection & baseline classifiers | *Exploring Automatic Diagnosis of COVID-19 from Crowdsourced Respiratory Sound Data* (Brown et al., ACM KDD) | `covid19_sounds_brown_2020` | 3.60 MB |
| **Models & Architectures** | State-of-the-art 2D attention on audio | *AST: Audio Spectrogram Transformer* (Gong et al., Interspeech) | `ast_gong_2021` | 0.42 MB |
| **Models & Architectures** | Lung sound classification on ICBHI | *RespireNet: Deep Neural Network for Abnormal Lung Sounds* (Gairola et al.) | `respiratory_cnn_gairola_2021` | 41.31 MB |
| **Models & Architectures** | Self-Supervised Learning (SSL) representations | *Contrastive Learning for Respiratory Sound Classification* (Choi et al.) | `contrastive_respiratory_2021` | 0.31 MB |
| **Preprocessing & Features** | Mel-spectrograms vs handcrafted MFCCs | *Acoustic Analysis and Feature Extraction of Cough Sounds: A Review* (Pahar et al.) | `cough_sound_analysis_review_2020` | 3.29 MB |
| **Clinical Validation & Bias** | Sensor variability and demographic confounding | *COVID-19 Detection from Audio: Challenges and the Risk of Confounding* (Coppock et al.) | `audio_confounding_bias_2021` | 6.12 MB |

---

## 3. Deep Dive: What `download_papers.py` Actually Does (Non-Obvious Engineering Patterns)

While downloading files might seem like a simple HTTP call, doing it robustly for a scientific ML pipeline requires several critical engineering patterns that are often overlooked:

### 3.1 Streaming vs. In-Memory Buffering ($O(1)$ RAM Complexity)
* **The Naive Way**: `response = httpx.get(url)` followed by `f.write(response.content)`.
* **The Problem**: Scientific PDFs with high-resolution spectrograms (such as `respiratory_cnn_gairola_2021.pdf` at **41.31 MB**) would be read completely into Python's heap memory before being written. When downloading large batches or running on limited RAM, this creates unnecessary memory spikes.
* **Our Implementation**: We use `with client.stream("GET", url) as response:` and iterate over `response.iter_bytes(chunk_size=8192)`. This writes data directly to disk in 8 KB chunks, keeping memory consumption flat at **~8 KB regardless of whether the file is 100 KB or 10 GB**.

### 3.2 Atomic Writes via Temporary Files (`.tmp` $\rightarrow$ `.rename()`)
* **The Problem**: If a download is interrupted midway (network timeout, process killed, laptop lid closed), a direct write to `paper_id.pdf` leaves a corrupt, half-written PDF on disk. Later, when the ingestion pipeline runs in Phase 1, `pypdf` will crash with cryptic EOF (End-of-File) syntax errors.
* **Our Implementation**: The script downloads chunks into a temporary file (`paper_id.tmp`). Only when the entire stream has completed **and** the file passes header validation is it atomically renamed to `paper_id.pdf`. If anything fails, the `.tmp` file is deleted. This guarantees that **any `.pdf` file in `data/raw/papers/` is 100% complete and valid**.

### 3.3 Binary Magic Bytes Header Validation (`%PDF` vs. HTTP 200 Traps)
* **The Problem**: An `HTTP 200 OK` status code does **not** guarantee that the response is actually a PDF! If an academic server (arXiv, PubMed, Cloudflare) hits a rate-limit or presents a bot-detection CAPTCHA, it often returns an HTML webpage with an `HTTP 200` status. If saved blindly, your dataset now contains HTML source code disguised as a PDF.
* **Our Implementation**: The ISO 32000 PDF specification mandates that all valid PDF files must start with the 4-byte ASCII sequence `%PDF` (`b"%PDF"`). Before renaming the file, `is_valid_pdf()` checks:
  ```python
  with open(file_path, "rb") as f:
      header = f.read(4)
      return header == b"%PDF"
  ```
  If the server sent an HTML error page, the magic bytes will be `<!DO` or `<htm`, the check fails immediately, and the corrupt download is rejected.

### 3.4 HTTP 301 Redirect Resolution for arXiv Endpoints
* **The Problem**: arXiv URLs formatted as `https://arxiv.org/pdf/{id}.pdf` are permalinks that issue an `HTTP 301 Moved Permanently` to `https://arxiv.org/pdf/{id}` (without the `.pdf` extension). Default HTTP libraries without redirect resolution will save a 0-byte or redirect HTML body.
* **Our Implementation**: `httpx.Client(follow_redirects=True)` automatically tracks the redirection chain to the canonical resource.

### 3.5 Scholarly API Etiquette & User-Agent Filtering
* **The Problem**: Academic repositories automatically throttle or block default automated User-Agents (e.g. `python-requests/...` or `httpx/...`) with `HTTP 403 Forbidden` to protect infrastructure.
* **Our Implementation**: We send a customized User-Agent header identifying the research project and repository URL (`https://github.com/samueldereje96/ResearchRAG`) and enforce a polite 1.0-second delay between downloads.

---

## 4. Current Corpus Status

### Full 35-Paper Target Corpus (Completed & Verified)
- **Status**: **35/35 papers successfully downloaded and validated**.
- **Storage**:
  - `data/raw/papers/` — 35 valid PDF files (~95 MB total).
  - `data/raw/metadata/` — 35 metadata JSON files.
- **Coverage**:
  1. **Benchmark Datasets & Longitudinal Studies**: Coswara (IISc), COUGHVID (EPFL), COVID-19 Sounds (Cambridge), ICBHI benchmark, Sarcos.
  2. **Feature Engineering & Acoustic Transforms**: Mel-spectrograms, MFCCs, eGeMAPS, Continuous Wavelet Transforms (CWT), SpecAugment.
  3. **Deep Learning & Transformer Models**: Audio Spectrogram Transformer (AST), RespireNet, CRNNs, Patch-based Spectrogram Transformers, Wav2Vec 2.0 / HuBERT audio SSL.
  4. **Clinical Validation, Sensor Bias & Confounding**: Cross-device microphone bias, demographic disparities, ambient noise sensitivity, and clinical culture baselines.

---

## 5. Next Step: Phase 1 (Scientific Document Ingestion Pipeline)

With the complete 35-paper development corpus in place, we proceed to **Phase 1**:
1. **Understanding the PDF Extraction Problem**: Multi-column flows, embedded figures, running headers/footers, and hyphenation.
2. **Structural Document Schema**: Defining what a parsed paper object looks like (`paper_id`, `title`, `abstract`, `sections: [{heading, text}]`, `references`).
3. **Extractor Implementation**: Building a clean, modular parser (`src/ingestion/parser.py`) and text normalizer (`src/ingestion/cleaner.py`).


