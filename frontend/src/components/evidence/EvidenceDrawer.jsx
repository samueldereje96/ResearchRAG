import React from "react";
import { X, ExternalLink, FileText, Quote, Compass } from "lucide-react";

export function EvidenceDrawer({ evidence, onClose, onOpenPaper }) {
  if (!evidence) return null;

  const {
    passage_id,
    paper_id,
    section_title,
    page,
    text,
    score,
    retrieval_type,
    original_rank,
    rerank_score,
    paper_metadata,
  } = evidence;

  const title = paper_metadata?.title || paper_id;
  const authors = paper_metadata?.authors?.slice(0, 3)?.join(", ") + (paper_metadata?.authors?.length > 3 ? " et al." : "");
  const year = paper_metadata?.year || 2021;
  const arxiv_id = paper_metadata?.arxiv_id;

  return (
    <aside className="evidence-drawer">
      {/* Header */}
      <div className="drawer-header">
        <div className="drawer-title">
          <Quote size={16} />
          <span>Evidence [{passage_id}]</span>
        </div>
        <button className="drawer-close-btn" onClick={onClose} title="Close Evidence Drawer">
          <X size={16} />
        </button>
      </div>

      {/* Content */}
      <div className="drawer-content">
        {/* Source Paper */}
        <div className="drawer-section">
          <div className="drawer-section-label">Source Paper</div>
          <div style={{ fontSize: "14px", fontWeight: 600, color: "var(--text-primary)", lineHeight: 1.4 }}>
            {title}
          </div>
          <div style={{ fontSize: "12.5px", color: "var(--text-secondary)", marginTop: "2px" }}>
            {authors} · {year}
          </div>
          {arxiv_id && (
            <div style={{ display: "flex", gap: "10px", marginTop: "6px" }}>
              <a
                href={`https://arxiv.org/abs/${arxiv_id}`}
                target="_blank"
                rel="noreferrer"
                style={{
                  fontSize: "12px",
                  color: "var(--text-muted)",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                  textDecoration: "underline",
                }}
              >
                <span>arXiv:{arxiv_id}</span>
                <ExternalLink size={12} />
              </a>
              {onOpenPaper && (
                <button
                  onClick={() => onOpenPaper(paper_id)}
                  style={{
                    fontSize: "12px",
                    color: "var(--text-primary)",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                    textDecoration: "underline",
                  }}
                >
                  <FileText size={12} />
                  <span>View Sections</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Location / Section */}
        <div className="drawer-section">
          <div className="drawer-section-label">Document Location</div>
          <div style={{ fontSize: "13.5px", fontWeight: 500, color: "var(--text-primary)" }}>
            {section_title || "General / Abstract"}
            {page ? ` · Page ${page}` : ""}
          </div>
        </div>

        {/* Exact Retrieved Chunk */}
        <div className="drawer-section">
          <div className="drawer-section-label">Exact Retrieved Passage</div>
          <div className="passage-box">
            {text}
          </div>
        </div>

        {/* Retrieval Metadata */}
        <div className="drawer-section">
          <div className="drawer-section-label">Retrieval Diagnostics</div>
          <div className="metadata-grid">
            <div className="metadata-item">
              <span className="metadata-label">Method</span>
              <span className="metadata-val">{retrieval_type || "Hybrid"}</span>
            </div>
            <div className="metadata-item">
              <span className="metadata-label">Relevance Score</span>
              <span className="metadata-val">{typeof score === "number" ? score.toFixed(4) : score}</span>
            </div>
            {original_rank && (
              <div className="metadata-item">
                <span className="metadata-label">Initial Rank</span>
                <span className="metadata-val">#{original_rank}</span>
              </div>
            )}
            {rerank_score !== undefined && (
              <div className="metadata-item">
                <span className="metadata-label">Cross-Encoder Logit</span>
                <span className="metadata-val">{rerank_score.toFixed(3)}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
