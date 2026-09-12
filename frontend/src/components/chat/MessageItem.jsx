import React from "react";
import { CitationBadge } from "./CitationBadge";
import { RetrievalTrace } from "./RetrievalTrace";

export function MessageItem({ message, onCitationClick }) {
  const isUser = message.role === "user";

  // Parses text to inject interactive CitationBadge components
  const renderFormattedContent = (content, citationsMap) => {
    if (!content) return null;

    // Splits by citations like [1], [2], [1, 2]
    const regex = /\[(\d+)\]/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(content)) !== null) {
      // Push preceding plain text
      if (match.index > lastIndex) {
        parts.push(content.slice(lastIndex, match.index));
      }

      const citationId = parseInt(match[1], 10);
      const meta = citationsMap ? citationsMap[citationId] : null;

      parts.push(
        <CitationBadge
          key={`cit-${match.index}-${citationId}`}
          id={citationId}
          metadata={meta}
          onClick={onCitationClick}
        />
      );

      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < content.length) {
      parts.push(content.slice(lastIndex));
    }

    // Split text parts by double line breaks to form paragraphs
    return (
      <div>
        {parts.map((part, idx) => {
          if (typeof part === "string") {
            return (
              <span key={idx} style={{ whiteSpace: "pre-wrap" }}>
                {part}
              </span>
            );
          }
          return part;
        })}
      </div>
    );
  };

  // Build a fast lookup map for citations
  const citationsMap = {};
  if (message.citations) {
    message.citations.forEach((c) => {
      citationsMap[c.passage_id] = c;
    });
  }

  return (
    <div className="message-row">
      <div className="message-sender">
        {isUser ? "You" : "Research RAG"}
      </div>

      <div
        className="message-content"
        style={
          isUser
            ? {
                backgroundColor: "var(--bg-secondary)",
                padding: "10px 14px",
                borderRadius: "8px",
                maxWidth: "85%",
                alignSelf: "flex-start",
              }
            : {}
        }
      >
        {isUser ? (
          <div style={{ whiteSpace: "pre-wrap" }}>{message.content}</div>
        ) : (
          renderFormattedContent(message.content, citationsMap)
        )}
      </div>

      {/* Sources list under Assistant response */}
      {!isUser && message.citations && message.citations.length > 0 && (
        <div style={{ marginTop: "12px", fontSize: "12.5px", color: "var(--text-secondary)" }}>
          <div style={{ fontWeight: 600, fontSize: "11.5px", color: "var(--text-muted)", textTransform: "uppercase", marginBottom: "4px" }}>
            Sources
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
            {message.citations.map((c) => (
              <div
                key={c.passage_id}
                onClick={() => onCitationClick(c.passage_id)}
                style={{ cursor: "pointer", display: "flex", alignItems: "baseline", gap: "6px" }}
                className="source-item-link"
              >
                <span className="citation-badge" style={{ margin: 0 }}>[{c.passage_id}]</span>
                <span style={{ textDecoration: "underline", color: "var(--text-primary)" }}>
                  {c.paper_id}
                </span>
                <span style={{ color: "var(--text-muted)" }}>
                  · {c.section_title || "General"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Retrieval Trace */}
      {!isUser && message.trace && (
        <RetrievalTrace trace={message.trace} />
      )}
    </div>
  );
}
