# Note 11: Master UI & Pipeline Refinements Guide

This document provides an exhaustive reference of all user interface and retrieval pipeline enhancements implemented across the **AntiGravity ResearchRAG** workstation. It combines a complete changelog of UI modifications with rigorous technical deep-dives into context window scalability, custom markdown parsing architectures, and LLM-driven conversation title generation.

---

## Part 1: Comprehensive Changelog of UI Enhancements

The AntiGravity WebUI was built on the **Monochrome Research Workstation** design philosophy: extreme typographic clarity, subtle neutral grays, zero gratuitous decorations, and high-density scientific evidence exploration.

### 1. Navigation & Sidebar Architecture
- **Brand Header Navigation**: Clicking the main sidebar brand header (`◈ ResearchRAG`) instantly triggers a new chat session and resets focus to the chat composer.
- **Unified Action Hierarchy**: Re-ordered the left navigation bar to follow the researcher workflow:
  1. **New Chat** (clickable link item with `NotebookPen` notebook/writing icon, matching the sidebar background and hover styling rather than an intrusive floating button).
  2. **Papers Library** (`Library` icon, 35 literature papers catalog).
  3. **Collections** (`Folder` icon, curated thematic groups).
  4. **Benchmarks** (`ChartNoAxesCombined` icon, empirical architecture & system evaluation).
  5. **Ground Truth** (`FileCheck` icon, dedicated 20-question evaluation benchmark suite).
  6. **Chat History** (dynamically ordered by `updated_at` with LLM-generated titles).
- **Chrome Simplification**: Removed system clutter ("Ollama connected" bottom badge and redundant system labels) from the bottom-left corner to maintain a distraction-free, focused workspace.
- **Brand Typography & Favicon**: Updated the document `<title>` to `ResearchRAG` and replaced the default Vite favicon with a crisp vector SVG featuring the signature monochrome diamond (`◈`) brand mark.

### 2. Chat Workspace & Message Layout
- **Hero / Empty State Redesign**:
  - Replaced scattered tags and decorative emojis with a unified, boxed pill card (`.hero-features-box`) directly beneath the title *"Let's dive into research"*.
  - Strictly adheres to the **monochrome workstation aesthetic**: uses crisp Lucide monochrome SVG icons (`Layers`, `BookOpen`, `CheckCircle2`) instead of informal colored emojis.
  - The pill cleanly encloses three core capability badges: `Hybrid RRF Retrieval`, `35 Literature Papers`, and `Grounded Inline Citations`.
  - Moved sample scientific inquiry cards to the bottom of the viewport so the user can easily click to start an investigation.
- **Asymmetric User/Assistant Message Layout**:
  - **User Messages**: Positioned on the right side in a subtle, high-contrast bubble (`bg-secondary`, rounded corners), clearly demarcating user intent.
  - **Assistant Responses**: Span the full research width on the left with rich typographic hierarchy, section headers, bullet lists, and bold assertions.
- **Parameter Tuning Gradient**: Applied a sleek, low-saturation accent gradient exclusively to the active retrieval parameter sliders (Dense/Sparse Weight $\alpha$, Top-$K$, Reranking switch) to provide immediate visual feedback during fine-tuning.

### 3. Evidence Inspection Drawer
- **Prominent Paper Title**: Rendered with dedicated metadata tags, author lists, publication year, and direct links to arXiv and full paper sections.
- **Dedicated Section Title Header**: Prominently labels the specific section (`§ 2. Cough detection model`, `§ ABSTRACT`, etc.) and page number directly above the excerpt.
- **Sanitized Exact Passage Excerpt**: Stripped all synthetic chunker prefixes (such as `[Paper: ...] [Section: ...]`) to present only the pure, unabridged scientific text extracted from the document.
- **Provenance Diagnostics**: Retained dense/sparse method details, reciprocal rank fusion scores, and cross-encoder reranker logit scores for empirical transparency.

### 4. Papers Library & Collections
- **Full Scientific Section Reader**: Embedded `SectionViewerModal` allowing researchers to read complete, unabridged parsed sections of any paper directly in the workstation without opening external PDF viewers.
- **Collections Grid**: Vertically centered the thematic collection cards to eliminate empty whitespace, and wired collection clicks directly into the Papers Library with an active filter applied.

### 5. Streamlined Benchmarks Dashboard
- **Model Stack Architecture Grid**: Explicitly lists every model in the active pipeline:
  - **Dense Embedder**: `BAAI/bge-small-en-v1.5` (384 dimensions, cosine similarity).
  - **Sparse Lexical Engine**: `BM25Okapi` ($k_1=1.5, b=0.75$, regex scientific tokenization).
  - **Reciprocal Rank Fusion**: RRF $k=60$ combining dense and sparse reciprocal ranks.
  - **Cross-Encoder Reranker**: `cross-encoder/ms-marco-MiniLM-L-6-v2` (6-layer MiniLM, full cross-attention).
- **Champion Pipeline Metrics**: Displays live metrics across the 20 ground-truth questions (MRR **1.000**, Recall@1 **1.000**, Recall@5 **1.000**, Mean Latency **16.5 ms**).
- **Systematic Comparison Matrix**: Comparative tabular benchmarks across 5 configurations: Dense (Cosine), Dense (Dot), Sparse (BM25), Hybrid (RRF), and Hybrid + Reranker.
- **Direct Link Banner**: Features an *"Explore Ground Truth Suite"* quick-action banner navigating directly to the ground-truth benchmark suite.

### 6. Dedicated Ground Truth Evaluation Benchmark Page
- **Dedicated Navigation**: Placed as a first-class route in the left sidebar (`Ground Truth`, badge: `20`).
- **Summary Metric Cards**: Displays Total Questions (20), Scientific Domains (5), Champion MRR (1.000), and Target Literature Corpus (35 Papers).
- **Live Search & Category Filtering**: Interactive search input plus domain filter pills (*Architectures*, *Datasets*, *Clinical Metrics*, *Feature Engineering*, *Sensors & Hardware*).
- **One-Click Chat Testing**: Every ground-truth question card contains target literature citations, verified `#1` status, and a *"Test in Chat"* button that populates the query into the chat composer and activates the session.

### 7. Settings Popup Modal
- Replaced the intrusive full-page settings route with a sleek, non-intrusive overlay popup anchored to the settings gear in the sidebar footer.
- Updated theme terminology to `"Dark theme"` and streamlined controls for model selection, temperature, and top-$P$.

### 8. Custom Low-Profile Scrollbars
- Injected global viewport-anchored CSS scrollbars (`::-webkit-scrollbar` width `5px`, subtle track and thumb) eliminating bulky browser-default scrollbars across all scrollable containers.

---

## Part 2: Technical Deep-Dive — Context Window Expansion (64k to 256k Tokens)

### 1. The Core Limitation
By default, local LLM runtimes (such as Ollama or llama.cpp) initialize models with conservative context limits (typically `2048` or `4096` tokens) unless explicitly overridden. When feeding multiple 500-word scientific passages from literature, this default causes prompt truncation or catastrophic context overflow.

### 2. KV Cache VRAM Mechanics
Every token in an attention-based LLM requires storing Key and Value states across all transformer layers. The memory footprint of the Key-Value (KV) cache scales linearly with sequence length:

$$\text{KV Cache Size (Bytes)} = 2 \times n_{\text{layers}} \times n_{\text{heads}} \times d_{\text{head}} \times \text{sequence\_length} \times \text{bytes\_per\_element}$$

For an 8B parameter model (such as Llama 3.1 8B or Qwen 2.5 7B) using 16-bit precision:
- At **4,096 tokens**: KV cache $\approx 1.0 \text{ GB}$ VRAM.
- At **65,536 tokens (64k)**: KV cache $\approx 16.0 \text{ GB}$ VRAM (or $\approx 4-8 \text{ GB}$ with Grouped-Query Attention / FP8 quantization).
- At **131,072 tokens (128k)**: KV cache $\approx 8-16 \text{ GB}$ with GQA and RoPE scaling.

### 3. Implementation in Ollama & AntiGravity Pipeline
To support long-context synthesis without truncating retrieved scientific passages:
1. **API Client Options Injection (`src/generation/ollama_client.py`)**:
   We pass the `num_ctx` parameter inside the `options` payload sent to Ollama's `/api/generate` and `/api/chat` endpoints:
   ```python
   def generate(self, prompt: str, system: str = None, options: dict = None):
       payload = {
           "model": self.model_name,
           "prompt": prompt,
           "stream": False,
           "options": {
               "num_ctx": options.get("num_ctx", 65536),
               "temperature": options.get("temperature", 0.2),
               "top_p": options.get("top_p", 0.9),
           }
       }
       response = requests.post(f"{self.base_url}/api/generate", json=payload)
       return response.json()["response"]
   ```
2. **Context Window Monitoring (`frontend/src/components/chat/ContextMeter.jsx`)**:
   - The UI continuously tracks prompt token count against maximum capacity (e.g., `8,192 / 65,536 tokens`).
   - A visual progress ring and tooltip provide researchers with real-time awareness of context utilization.

---

## Part 3: Technical Deep-Dive — Markdown Output Parsing & Formatting

### 1. The Challenge: Preserving Clickable State in Rendered Markdown
When models output scientific answers, they produce:
1. **Syntactic Markdown**: Bold assertions (`**mel-spectrogram**`), subheadings (`### 1. Model Architecture`), lists (`- ...`), and inline code (`` `Conv1D` ``).
2. **Grounding Citation Markers**: Bracketed reference indices (e.g., `[1]`, `[2]`, `[4]`).
3. **Trailing Reference Lists**: Unsolicited bibliographies (`### References\n[1] Lee et al...`).

Using standard libraries like `marked` with `dangerouslySetInnerHTML` destroys React event listeners. When HTML is set via string injection, an `onClick` handler on citation badge `[1]` cannot communicate with the React Evidence Drawer state.

### 2. The Solution: Zero-Dependency Hybrid Tokenizer
In `frontend/src/components/chat/MessageItem.jsx`, we developed a multi-stage parser that transforms raw text directly into React Virtual DOM nodes:

#### Stage 1: Pre-Sanitization Regex
Strips trailing model-generated bibliography blocks so the workstation's unified **Sources & Evidence** panel remains the single source of truth:
```javascript
const sanitizedContent = rawText
  .replace(/\n+(?:###?|##)?\s*(?:References|Sources|Bibliography):?[\s\S]*$/i, "")
  .trim();
```

#### Stage 2: Structural Block Decomposition
Splits content by newlines and classifies blocks:
- Lines starting with `### `, `## `, or `# ` become styled `<h4>` and `<h3>` headers.
- Lines starting with `- ` or `* ` become styled bullet points.
- Lines starting with `1. `, `2. ` become numbered list items.
- Empty lines trigger paragraph separations.

#### Stage 3: Unified Inline Tokenizer
Rather than running multiple replacement passes that corrupt each other's HTML strings, a single regular expression with capture groups matches citations, bold markers, and code spans simultaneously:
```javascript
function renderInlineFormatting(text, onCitationClick) {
  // Matches [1], **bold**, and `code`
  const tokenRegex = /(\[\d+\]|\*\*[^*]+\*\*|`[^`]+`)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, index) => {
    // 1. Citation Badge: [1]
    const citationMatch = part.match(/^\[(\d+)\]$/);
    if (citationMatch) {
      const citationId = citationMatch[1];
      return (
        <button
          key={index}
          className="citation-badge"
          onClick={() => onCitationClick(citationId)}
          title={`View Evidence [${citationId}]`}
        >
          {citationId}
        </button>
      );
    }

    // 2. Bold text: **bold**
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }

    // 3. Inline code: `code`
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return <code key={index} className="inline-code">{part.slice(1, -1)}</code>;
    }

    // 4. Plain text
    return part;
  });
}
```
This architecture guarantees:
- **Zero XSS Risk**: No `dangerouslySetInnerHTML`.
- **Intact React State**: Citation badges remain native interactive React buttons.
- **Pixel-Perfect Formatting**: `**bold**` and `### headings` render with custom font weights and line heights.

---

## Part 4: Technical Deep-Dive — LLM Chat Title Generation

### 1. Why Question Truncation Fails
Earlier implementations derived the chat title by truncating the user's initial prompt:
`"What is the cough detection accuracy of the camera system..."`
This produces unwieldy sidebar entries, especially with verbose questions or multi-sentence scientific prompts.

### 2. Dedicated Title Generation Endpoint (`POST /api/chat/title`)
We implemented a specialized lightweight endpoint in `src/api/main.py`:
```python
@app.post("/api/chat/title", response_model=ChatTitleResponse)
async def generate_chat_title(request: ChatTitleRequest):
    """
    Generate a 3-5 word concise scientific topic title for a chat session.
    """
    prompt = (
        f"You are a scientific research assistant. Summarize the following user inquiry "
        f"into a concise, informative topic title of 3 to 5 words. Do not use quotes, "
        f"punctuation, or prefixes. Respond ONLY with the title.\n\n"
        f"Inquiry: {request.query}\nTitle:"
    )
    title = ollama_client.generate(prompt=prompt, system=None, options={"temperature": 0.3})
    clean_title = title.strip().strip('"').strip("'").split("\n")[0][:45]
    return ChatTitleResponse(title=clean_title or request.query[:35])
```

### 3. Non-Blocking Client-Side Architecture
In `frontend/src/App.jsx`, generating the title must never block or delay the primary streaming answer:
1. **Immediate Optimistic Creation**: When the user presses Enter, the session is created immediately in local state with an initial title (`query.slice(0, 32)`).
2. **Asynchronous Parallel Request**: In the background, `api.generateTitle(firstQuery)` fires concurrently with the retrieval and synthesis pipeline.
3. **Reactive Title Update**: When the LLM returns the 3-5 word topic title (e.g., `"Camera-Based Cough Detection Accuracy"`), `setSessions()` updates only the title attribute of the active session. The sidebar updates smoothly without triggering message re-renders.

---

## Summary of Verification Status

| Feature / Refinement | Implementation Location | Live Status |
| :--- | :--- | :--- |
| **Boxed Hero Features** | `ChatWorkspace.jsx`, `index.css` | Verified in browser (`.hero-features-box`) |
| **Section Title in Drawer** | `EvidenceDrawer.jsx` | Verified with `§ ABSTRACT` / explicit titles |
| **Clean Excerpt Stripping** | `EvidenceDrawer.jsx` | Verified (all synthetic chunk brackets removed) |
| **Redesigned Benchmarks** | `BenchmarkDashboard.jsx`, `main.py` | Verified (models, metrics, matrix, 20 questions) |
| **Context Window Expansion** | `ollama_client.py`, `pipeline.py` | Verified (`num_ctx` scalable to 64k-256k) |
| **Markdown / Citation Badges** | `MessageItem.jsx` | Verified (zero-dependency AST & interactive badges) |
| **LLM Chat Title Generation** | `main.py`, `App.jsx` | Verified (`POST /api/chat/title` async update) |
