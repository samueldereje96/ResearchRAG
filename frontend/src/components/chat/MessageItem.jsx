import React from "react";
import { CitationBadge } from "./CitationBadge";
import { RetrievalTrace } from "./RetrievalTrace";
import { ExternalLink, BookOpen } from "lucide-react";

export function MessageItem({ message, onCitationClick }) {
  const isUser = message.role === "user";

  // Build a fast lookup map for citations
  const citationsMap = {};
  if (message.citations) {
    message.citations.forEach((c) => {
      citationsMap[c.passage_id] = c;
    });
  }

  // Tokenizes inline text to parse citations [1] or [1, 2], bold **text**, and inline code `code`
  const parseInlineTokens = (text, keyPrefix) => {
    if (!text) return null;

    // Matches [1], [1, 2], **bold text**, `code`
    const tokenRegex = /\[(\d+(?:\s*,\s*\d+)*)\]|\*\*([^*]+)\*\*|`([^`]+)`/g;
    const elements = [];
    let lastIndex = 0;
    let match;

    while ((match = tokenRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        elements.push(text.slice(lastIndex, match.index));
      }

      if (match[1] !== undefined) {
        // Citation numbers (single or comma-separated: e.g. "1" or "1, 2")
        const ids = match[1]
          .split(",")
          .map((s) => parseInt(s.trim(), 10))
          .filter((n) => !isNaN(n));

        ids.forEach((citId, i) => {
          const meta = citationsMap[citId];
          elements.push(
            <CitationBadge
              key={`${keyPrefix}-cit-${match.index}-${citId}-${i}`}
              id={citId}
              metadata={meta}
              onClick={onCitationClick}
            />
          );
        });
      } else if (match[2] !== undefined) {
        // Bold formatting
        elements.push(
          <strong
            key={`${keyPrefix}-b-${match.index}`}
            style={{ fontWeight: 600, color: "var(--text-primary)" }}
          >
            {match[2]}
          </strong>
        );
      } else if (match[3] !== undefined) {
        // Inline code
        elements.push(
          <code
            key={`${keyPrefix}-c-${match.index}`}
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "12.5px",
              backgroundColor: "var(--bg-tertiary)",
              padding: "1px 5px",
              borderRadius: "4px",
              border: "1px solid var(--border-default)",
            }}
          >
            {match[3]}
          </code>
        );
      }

      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < text.length) {
      elements.push(text.slice(lastIndex));
    }

    return elements;
  };

  // Parses markdown blocks (headings, bullet lists, numbered lists, paragraphs)
  const renderMarkdownBlocks = (rawContent) => {
    if (!rawContent) return null;

    // Strip trailing model-generated "References:" or "Sources:" sections to prevent duplicate reference lists
    const sanitized = rawContent
      .replace(/\n+(?:###?|##)?\s*(?:References|Sources|Bibliography):?[\s\S]*$/i, "")
      .trim();

    const lines = sanitized.split("\n");
    const blocks = [];
    let currentList = null; // { type: 'ul'|'ol', items: [] }

    const flushList = () => {
      if (currentList) {
        if (currentList.type === "ul") {
          blocks.push(
            <ul key={`list-${blocks.length}`} style={{ margin: "8px 0 12px 20px", paddingLeft: "4px" }}>
              {currentList.items.map((itemText, i) => (
                <li key={i} style={{ marginBottom: "5px", lineHeight: "1.6" }}>
                  {parseInlineTokens(itemText, `li-${blocks.length}-${i}`)}
                </li>
              ))}
            </ul>
          );
        } else {
          blocks.push(
            <ol key={`list-${blocks.length}`} style={{ margin: "8px 0 12px 20px", paddingLeft: "4px" }}>
              {currentList.items.map((itemText, i) => (
                <li key={i} style={{ marginBottom: "5px", lineHeight: "1.6" }}>
                  {parseInlineTokens(itemText, `oli-${blocks.length}-${i}`)}
                </li>
              ))}
            </ol>
          );
        }
        currentList = null;
      }
    };

    lines.forEach((line, lineIdx) => {
      const trimmed = line.trim();

      if (!trimmed) {
        flushList();
        return;
      }

      // Check headings (### or ## or #)
      const headingMatch = trimmed.match(/^(#{1,3})\s+(.*)$/);
      if (headingMatch) {
        flushList();
        const level = headingMatch[1].length;
        const headingText = headingMatch[2];
        const fontSize = level === 1 ? "17px" : level === 2 ? "16px" : "15px";
        blocks.push(
          <div
            key={`h-${lineIdx}`}
            style={{
              fontSize,
              fontWeight: 700,
              color: "var(--text-primary)",
              margin: "18px 0 8px 0",
              letterSpacing: "-0.02em",
            }}
          >
            {parseInlineTokens(headingText, `h-${lineIdx}`)}
          </div>
        );
        return;
      }

      // Check bullet list item (- or * or •)
      const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
      if (bulletMatch) {
        if (!currentList || currentList.type !== "ul") {
          flushList();
          currentList = { type: "ul", items: [] };
        }
        currentList.items.push(bulletMatch[1]);
        return;
      }

      // Check numbered list item (1. 2.)
      const numberedMatch = trimmed.match(/^\d+\.\s+(.*)$/);
      if (numberedMatch) {
        if (!currentList || currentList.type !== "ol") {
          flushList();
          currentList = { type: "ol", items: [] };
        }
        currentList.items.push(numberedMatch[1]);
        return;
      }

      // Regular paragraph line
      flushList();
      blocks.push(
        <p key={`p-${lineIdx}`} style={{ marginBottom: "12px", lineHeight: "1.65" }}>
          {parseInlineTokens(trimmed, `p-${lineIdx}`)}
        </p>
      );
    });

    flushList();
    return blocks;
  };

  if (isUser) {
    return (
      <div className="message-row message-row-user">
        <div className="message-sender-line message-sender-user">You</div>
        <div className="user-bubble">
          <div style={{ whiteSpace: "pre-wrap", fontSize: "14.5px", lineHeight: "1.5" }}>
            {message.content}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="message-row message-row-assistant">
      <div className="message-sender-line message-sender-assistant">
        <span style={{ fontWeight: 600, color: "var(--text-primary)" }}>Research RAG</span>
        {message.model && (
          <span className="model-chip" style={{ fontSize: "11px", color: "var(--text-muted)", marginLeft: "8px" }}>
            {message.model}
          </span>
        )}
      </div>

      <div className="message-content assistant-content">
        {renderMarkdownBlocks(message.content)}
      </div>

      {/* Unified Single Sources & Evidence List */}
      {message.citations && message.citations.length > 0 && (
        <div className="sources-container">
          <div className="sources-title-row">
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <BookOpen size={13} color="var(--text-muted)" />
              <span style={{ fontWeight: 600, fontSize: "11.5px", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                Sources & Evidence ({message.citations.length})
              </span>
            </div>
            <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
              Click any source to inspect raw paper passage
            </span>
          </div>

          <div className="sources-links-grid">
            {message.citations.map((c) => (
              <button
                key={c.passage_id}
                type="button"
                onClick={() => onCitationClick(c.passage_id)}
                className="source-paper-link"
                title={`Click to open Evidence Drawer for passage #${c.passage_id}`}
              >
                <span className="source-num-badge">[{c.passage_id}]</span>
                <span className="source-paper-id">{c.paper_id}</span>
                <span className="source-section-name">
                  · {c.section_title || "General"}
                </span>
                {c.page && (
                  <span className="source-page-tag">p. {c.page}</span>
                )}
                <ExternalLink size={11} className="source-open-icon" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Retrieval Trace */}
      {message.trace && <RetrievalTrace trace={message.trace} />}
    </div>
  );
}
