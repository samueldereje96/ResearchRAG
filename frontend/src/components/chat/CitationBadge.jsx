import React, { useState } from "react";

export function CitationBadge({ id, metadata, onClick }) {
  const [isHovered, setIsHovered] = useState(false);

  const previewText = metadata
    ? `${metadata.paper_id} · ${metadata.section_title || "General"}`
    : `Passage [${id}]`;

  return (
    <span style={{ position: "relative", display: "inline-block" }}>
      <button
        className="citation-badge"
        onClick={() => onClick(id)}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        title={previewText}
      >
        [{id}]
      </button>

      {isHovered && metadata && (
        <span
          style={{
            position: "absolute",
            bottom: "calc(100% + 4px)",
            left: "50%",
            transform: "translateX(-50%)",
            backgroundColor: "var(--text-primary)",
            color: "var(--text-inverse)",
            padding: "4px 8px",
            borderRadius: "4px",
            fontSize: "11px",
            whiteSpace: "nowrap",
            zIndex: 100,
            pointerEvents: "none",
            boxShadow: "0 2px 8px rgba(0, 0, 0, 0.15)",
          }}
        >
          {previewText}
        </span>
      )}
    </span>
  );
}
