# Note 10: Markdown Rendering, Inline Citation Badges, and UI Mechanisms

This technical note documents how model outputs are parsed, formatted, and rendered in the AntiGravity WebUI, specifically addressing the transformation of raw markdown tokens (e.g., `**bold**`, `### headings`, lists) into interactive, richly styled React elements while preserving stateful citation badge interactions.

---

## 1. The Challenge

When a scientific LLM produces an evidence-grounded answer, it outputs a combination of:
1. **Markdown Formatting Syntax**: Bold assertions (`**text**`), thematic subheadings (`### 1. Acoustic Representations`), bullet points (`- Mel filterbank`), numbered lists (`1. ...`), and inline code (`` `128-dim` ``).
2. **Scientific Citation Brackets**: Grounding markers such as `[1]`, `[2]`, or multi-passage citations `[1, 2]`.
3. **Trailing Reference Lists**: Models frequently append a static textual `### References` or `Sources:` section at the bottom of their completion.

### Why Standard Markdown Libraries Fall Short
Using generic third-party markdown renderers (like `dangerouslySetInnerHTML` with `marked` or basic `react-markdown`) poses several problems in an evidence-grounded research workstation:
- **Event Handler Severance**: Turning text into raw HTML strings breaks React state bindings, preventing inline citation brackets `[1]` from dispatching click events to open the Evidence Inspection Drawer.
- **Visual Clutter & Duplication**: Models outputting static references lists create cognitive dissonance when the workstation already renders interactive citation cards below the message.
- **Component Injection Complexity**: Embedding custom React interactive badges inside deeply nested markdown ASTs often causes hydration errors or styling collisions.

---

## 2. The Solution Architecture

In `frontend/src/components/chat/MessageItem.jsx`, we implemented a zero-dependency, two-stage parsing pipeline:

```
Raw Model Output
       │
       ▼
[Stage 1: Pre-Sanitization] ───► Strips trailing model-generated "### References" lists
       │
       ▼
[Stage 2: Block-Level Parser] ───► Identifies Headings (###), Bullet/Numbered Lists, Paragraphs
       │
       ▼
[Stage 3: Unified Tokenizer Regex] ───► Tokenizes [Citations], **Bold**, and `Code`
       │
       ▼
[Interactive React Virtual DOM] ───► <strong>, <code>, and <CitationBadge onClick={...} />
```

---

## 3. Implementation Details

### A. Stage 1: Pre-Sanitization (Eliminating Redundant References)
Before formatting text blocks, any model-appended static reference or bibliography section is stripped using a negative Lookbehind/anchor regex:
```javascript
const sanitized = rawContent
  .replace(/\n+(?:###?|##)?\s*(?:References|Sources|Bibliography):?[\s\S]*$/i, "")
  .trim();
```
This ensures that the user interface exclusively controls source provenance through the unified, clickable **Sources & Evidence** panel.

---

### B. Stage 2: Block-Level Parser
The sanitized text is split by newline characters to separate structural elements:
1. **Headings (`#`, `##`, `###`)**:
   ```javascript
   const headingMatch = trimmed.match(/^(#{1,3})\s+(.*)$/);
   if (headingMatch) {
     const level = headingMatch[1].length;
     const fontSize = level === 1 ? "17px" : level === 2 ? "16px" : "15px";
     blocks.push(
       <div key={`h-${idx}`} style={{ fontSize, fontWeight: 700, margin: "18px 0 8px 0" }}>
         {parseInlineTokens(headingMatch[2], ...)}
       </div>
     );
   }
   ```
2. **Lists (`-`, `*`, `1.`)**: Consecutive list items are grouped into `<ul>` or `<ol>` containers, each item parsed through inline tokenization.
3. **Paragraphs**: Standard text lines are rendered as `<p style={{ marginBottom: "12px", lineHeight: "1.65" }}>`.

---

### C. Stage 3: Unified Inline Tokenizer (The `**bold**` & `[n]` Correction)
The core inline tokenization is executed in a single pass using a combined regular expression with capturing groups:

$$\text{Regex: } \underbrace{\backslash[(\backslash d+(?:\backslash s*,\backslash s*\backslash d+)*)\backslash]}_{\text{Group 1: Citations [1] or [1, 2]}} \quad|\quad \underbrace{\backslash*\backslash*([^*]+)\backslash*\backslash*}_{\text{Group 2: Bold **text**}} \quad|\quad \underbrace{\backslash`([^`]+)\backslash`}_{\text{Group 3: Inline `code`}}$$

```javascript
const tokenRegex = /\[(\d+(?:\s*,\s*\d+)*)\]|\*\*([^*]+)\*\*|`([^`]+)`/g;
```

#### How Each Group is Resolved:
1. **Group 1 (`[1]` or `[1, 2]` - Citations)**:
   - Slices comma-separated numbers: `match[1].split(',').map(n => parseInt(n.trim(), 10))`.
   - Looks up chunk provenance from `citationsMap[id]`.
   - Instantiates `<CitationBadge id={id} metadata={meta} onClick={onCitationClick} />`.
   - Clicking this badge triggers an immediate slide-out animation of the Evidence Inspection Drawer focused on that exact chunk.
2. **Group 2 (`**text**` - Bold)**:
   - Extracts `match[2]`.
   - Returns a styled `<strong>` element:
     ```jsx
     <strong key={`b-${match.index}`} style={{ fontWeight: 600, color: "var(--text-primary)" }}>
       {match[2]}
     </strong>
     ```
3. **Group 3 (`` `text` `` - Inline Code)**:
   - Returns a styled `<code>` element with monospace typography (`Geist Mono`).

---

## 4. Performance & Reliability Benefits

| Aspect | Generic Markdown Parser | AntiGravity Custom Pipeline |
| :--- | :--- | :--- |
| **Citation Interactivity** | Broken (renders as static `[1]` string) | **100% interactive `<CitationBadge />`** |
| **Drawer Linking** | Requires DOM manipulation hacks | **Direct React state prop (`onCitationClick`)** |
| **Bundle Size** | ~45 KB – 80 KB (`marked` / `remark`) | **0 KB (zero extra dependencies)** |
| **Redundant Sources** | Statically rendered twice | **Sanitized & unified into interactive drawer cards** |
| **Multi-Citation Support** | Often misparsed as bracket text | **Native parsing of `[1]`, `[1, 2]`, `[1, 2, 3]`** |

---

## 5. Summary
By handling block layout (headings and lists) at the outer loop and inline styling (bold, code, citations) via a single-pass tokenization regex, the workstation achieves ChatGPT-grade markdown clarity while supporting scientific, evidence-grounded inspection.
