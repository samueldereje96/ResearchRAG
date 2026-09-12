import React from "react";
import { X, ExternalLink, FileText, Quote, Compass, BookOpen } from "lucide-react";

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
  const authors =
    paper_metadata?.authors?.slice(0, 3)?.join(", ") +
    (paper_metadata?.authors?.length > 3 ? " et al." : "");
  const year = paper_metadata?.year || 2021;
  const arxiv_id = paper_metadata?.arxiv_id;

  // Extract explicit section heading if encoded in chunk
  const rawSectionFromText = text?.match(/\[Section:\s*([^\]]+)\]/i)?.[1];
  const displaySectionTitle = rawSectionFromText || section_title || "General / Abstract";

  // Strip contextual chunk metadata prefix e.g. "[Paper: ...] [Section: ...]"
  const cleanExcerpt = (text || "")
    .replace(/^\[Paper:[^\]]+\]\s*(?:\[Section:[^\]]+\])?\s*/i, "")
    .trim();

  return (
    <aside className="evidence-drawer">
      {/* Header */}
      <div className="drawer-header">
        <div className="drawer-title">
          <Quote size={16} />
          <span>Evidence Citation [{passage_id}]</span>
        </div>
        <button className="drawer-close-btn" onClick={onClose} title="Close Evidence Drawer">
          <X size={16} />
        </button>
      </div>

      {/* Content */}
      <div className="drawer-content">
        {/* Exact Retrieved Evidence Section: Title clearly, Section clearly, then Excerpt */}
        <div className="drawer-section">
          <div className="drawer-section-label">Retrieved Evidence Passage</div>

          <div
            style={{
              backgroundColor: "var(--bg-secondary)",
              border: "1px solid var(--border-default)",
              borderRadius: "8px",
              padding: "14px 16px",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            {/* 1. Paper Title clearly */}
            <div>
              <div
                style={{
                  fontSize: "11px",
                  fontWeight: 600,
                  textTransform: "uppercase",
                  color: "var(--text-muted)",
                  letterSpacing: "0.04em",
                  marginBottom: "3px",
                }}
              >
                Paper Title
              </div>
              <div
                style={{
                  fontSize: "14.5px",
                  fontWeight: 600,
                  color: "var(--text-primary)",
                  lineHeight: 1.4,
                }}
              >
                {title}
              </div>
              <div
                style={{
                  fontSize: "12px",
                  color: "var(--text-secondary)",
                  marginTop: "2px",
                }}
              >
                {authors} · {year}
              </div>
              {arxiv_id && (
                <div style={{ display: "flex", gap: "10px", marginTop: "6px" }}>
                  <a
                    href={`https://arxiv.org/abs/${arxiv_id}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      fontSize: "11.5px",
                      color: "var(--text-muted)",
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      textDecoration: "underline",
                    }}
                  >
                    <span>arXiv:{arxiv_id}</span>
                    <ExternalLink size={11} />
                  </a>
                  {onOpenPaper && (
                    <button
                      onClick={() => onOpenPaper(paper_id)}
                      style={{
                        fontSize: "11.5px",
                        color: "var(--text-primary)",
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                        textDecoration: "underline",
                        cursor: "pointer",
                      }}
                    >
                      <FileText size={11} />
                      <span>View Full Paper Sections</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* 2. Section Title clearly */}
            <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: "10px" }}>
              <div
                style={{
                  fontSize: "11px",
                  fontWeight: 600,
                  textTransform: "uppercase",
                  color: "var(--text-muted)",
                  letterSpacing: "0.04em",
                  marginBottom: "4px",
                }}
              >
                Section Title
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "8px",
                }}
              >
                <div
                  style={{
                    fontSize: "13.5px",
                    fontWeight: 600,
                    color: "var(--text-primary)",
                  }}
                >
                  § {displaySectionTitle}
                </div>
                {page && (
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "11px",
                      color: "var(--text-muted)",
                      backgroundColor: "var(--bg-tertiary)",
                      padding: "2px 6px",
                      borderRadius: "4px",
                    }}
                  >
                    p. {page}
                  </span>
                )}
              </div>
            </div>

            {/* 3. The exact passage / part */}
            <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: "10px" }}>
              <div
                style={{
                  fontSize: "11px",
                  fontWeight: 600,
                  textTransform: "uppercase",
                  color: "var(--text-muted)",
                  letterSpacing: "0.04em",
                  marginBottom: "6px",
                }}
              >
                Exact Text Passage
              </div>
              <div
                className="passage-box"
                style={{
                  fontSize: "13px",
                  lineHeight: 1.6,
                  color: "var(--text-primary)",
                  backgroundColor: "var(--bg-primary)",
                  border: "1px solid var(--border-default)",
                  borderRadius: "6px",
                  padding: "12px",
                  maxHeight: "260px",
                  overflowY: "auto",
                }}
              >
                {cleanExcerpt}
              </div>
            </div>
          </div>
        </div>

        {/* Retrieval Diagnostics Metadata */}
        <div className="drawer-section">
          <div className="drawer-section-label">Retrieval Diagnostics</div>
          <div className="metadata-grid">
            <div className="metadata-item">
              <span className="metadata-label">Method</span>
              <span className="metadata-val">{retrieval_type || "Hybrid RRF"}</span>
            </div>
            <div className="metadata-item">
              <span className="metadata-label">Relevance Score</span>
              <span className="metadata-val">
                {typeof score === "number" ? score.toFixed(4) : score}
              </span>
            </div>
            {original_rank && (
              <div className="metadata-item">
                <span className="metadata-label">Initial Rank</span>
                <span className="metadata-val">#{original_rank}</span>
              </div>
            )}
            {rerank_score !== undefined && (
              <div className="metadata-item">
                <span className="metadata-label">Cross-Encoder</span>
                <span className="metadata-val">{rerank_score.toFixed(3)}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
