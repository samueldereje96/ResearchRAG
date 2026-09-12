# Phase 6: AntiGravity WebUI — Monochrome Research Workstation

## 1. Overview & Objectives
This document details the architecture, design tokens, component hierarchy, and integration of the **AntiGravity WebUI**.

Adhering strictly to the design specification:
> **Monochrome research workstation — ChatGPT-like simplicity with scientific/research-grade evidence inspection.**

---

## 2. Visual Principles & Palette

### Design Tenets:
- **Monochrome Workstation**: Strict black, white, and neutral grays.
- **No Gradients, No AI Glow**: Clean flat surfaces, subtle borders, high contrast.
- **Semantic Color for State Only**: Green (connected/online), Amber (warning), Red (error).
- **Typography**: Inter for UI and reading; JetBrains Mono for metrics and citations.
- **Iconography**: Lucide React icons (16–18px) used consistently.

### Color Tokens:
| Token | Light Theme (Default) | Dark Theme (True Black) |
| :--- | :---: | :---: |
| `--bg-primary` | `#FFFFFF` | `#000000` |
| `--bg-secondary` | `#F7F7F7` | `#0A0A0A` |
| `--text-primary` | `#000000` | `#FFFFFF` |
| `--text-secondary` | `#525252` | `#A3A3A3` |
| `--border-default` | `#E5E5E5` | `#262626` |
| `--status-success` | `#16A34A` | `#22C55E` |

---

## 3. Application Architecture

```
┌─────────────────┬───────────────────────────────────┬─────────────────────┐
│                 │                                   │                     │
│  LEFT SIDEBAR   │          MAIN WORKSPACE           │   EVIDENCE DRAWER   │
│  (260px)        │                                   │   (440px)           │
│                 │  Scientific Query Workspace       │                     │
│  ◈ Research RAG │  Conversation Area                │  [1] Source Paper   │
│  + New Chat     │  ┌─────────────────────────────┐  │  Title & Authors    │
│                 │  │ User question               │  │  Location           │
│  CHAT           │  └─────────────────────────────┘  │  Exact Passage      │
│   History       │  Research RAG                     │  Diagnostics:       │
│                 │  Answer with [1], [2] badges...   │  - Method: Hybrid   │
│  RESEARCH       │  ⌄ Retrieval trace                │  - Score: 0.0328    │
│   Papers (35)   │                                   │  - Rank: #1         │
│   Collections   │  ┌─────────────────────────────┐  │                     │
│   Benchmarks    │  │ Ask a research question...  │  │                     │
│                 │  │ Hybrid ▾  Model ▾  ⚙    ↑   │  │                     │
│  SYSTEM         │  └─────────────────────────────┘  │                     │
│   Settings      │                                   │                     │
└─────────────────┴───────────────────────────────────┴─────────────────────┘
```

---

## 4. Key Differentiating Research Capabilities

1. **Persistent Three-Column Layout**:
   - Clicking citation `[1]`, `[2]` slides out the right Evidence Drawer without occluding or unmounting the active chat dialogue.
2. **Exact Retrieved Passages**:
   - Displays the unparaphrased raw text chunk with exact section names (`AST Architecture`, `Data Collection Protocol`) and cosine/RRF similarity scores.
3. **Retrieval Method Selector**:
   - Toggles on the fly between **Hybrid (RRF)**, **Dense Semantic**, **BM25 Lexical**, and **Hybrid + Cross-Encoder Reranking**.
4. **Model-Agnostic Engine**:
   - Automatically detects and routes across installed WSL Ollama models (`llama3.1:8b`, `qwen2.5:3b`, etc.).
5. **Literature Catalog & Section Inspector**:
   - Browse all 35 papers, read abstracts, and expand parsed hierarchical sections.
6. **Benchmark Dashboard**:
   - Visualizes empirical Recall@1, Recall@5, MRR, and Latency across the 5 retrieval configurations.

---

## 5. Deployment & Execution
- **FastAPI Backend Server**: Running on `http://127.0.0.1:8000` (`src.api.main:app`).
- **React Frontend (Vite)**: Running on `http://127.0.0.1:5173`.
