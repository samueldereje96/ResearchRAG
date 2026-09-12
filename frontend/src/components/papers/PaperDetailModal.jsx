import React, { useEffect, useState } from "react";
import { X, ExternalLink, FileText } from "lucide-react";
import { api } from "../../api/client";

export function PaperDetailModal({ paperId, onClose }) {
  const [paper, setPaper] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedSection, setSelectedSection] = useState(null);

  useEffect(() => {
    if (!paperId) return;
    setIsLoading(true);
    api
      .getPaper(paperId)
      .then((data) => {
        setPaper(data);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setIsLoading(false);
      });
  }, [paperId]);

  if (!paperId) return null;

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(0, 0, 0, 0.4)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 200,
        padding: "20px",
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "760px",
          maxHeight: "85vh",
          backgroundColor: "var(--bg-primary)",
          border: "1px solid var(--border-default)",
          borderRadius: "10px",
          boxShadow: "0 10px 30px rgba(0, 0, 0, 0.15)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: "16px 20px",
            borderBottom: "1px solid var(--border-default)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", fontWeight: 600 }}>
            <FileText size={16} />
            <span>Paper Inspection</span>
          </div>
          <button onClick={onClose} style={{ padding: "4px", color: "var(--text-muted)" }}>
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: "auto", padding: "20px" }}>
          {isLoading ? (
            <div style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>
              Loading paper sections...
            </div>
          ) : paper ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
              <div>
                <h2 style={{ fontSize: "17px", fontWeight: 600, lineHeight: 1.35, color: "var(--text-primary)" }}>
                  {paper.title}
                </h2>
                <div style={{ fontSize: "13px", color: "var(--text-secondary)", marginTop: "4px" }}>
                  {paper.authors.join(", ")} · {paper.year}
                </div>
                {paper.arxiv_id && (
                  <div style={{ marginTop: "6px" }}>
                    <a
                      href={`https://arxiv.org/abs/${paper.arxiv_id}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        fontSize: "12px",
                        color: "var(--text-muted)",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        textDecoration: "underline",
                      }}
                    >
                      <span>arXiv:{paper.arxiv_id}</span>
                      <ExternalLink size={12} />
                    </a>
                  </div>
                )}
              </div>

              {/* Abstract */}
              <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: "14px" }}>
                <div style={{ fontSize: "11.5px", fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: "6px" }}>
                  Abstract
                </div>
                <div style={{ fontSize: "13.5px", lineHeight: 1.6, color: "var(--text-secondary)" }}>
                  {paper.abstract}
                </div>
              </div>

              {/* Extracted Sections */}
              <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: "14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                  <div style={{ fontSize: "11.5px", fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase" }}>
                    Parsed Sections ({paper.total_sections})
                  </div>
                  <span style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>
                    Indexed into Section-Aware Chunks
                  </span>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {paper.sections.map((sec, i) => (
                    <div
                      key={i}
                      onClick={() => setSelectedSection(selectedSection === i ? null : i)}
                      style={{
                        padding: "10px 14px",
                        border: "1px solid var(--border-default)",
                        borderRadius: "6px",
                        backgroundColor: "var(--bg-secondary)",
                        cursor: "pointer",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontSize: "13.5px", fontWeight: 500, color: "var(--text-primary)" }}>
                          {sec.section_title}
                        </span>
                        <span style={{ fontSize: "11px", fontFamily: "var(--font-mono)", color: "var(--text-muted)" }}>
                          {sec.text_length} chars
                        </span>
                      </div>
                      {selectedSection === i && (
                        <div
                          style={{
                            marginTop: "10px",
                            padding: "12px 14px",
                            backgroundColor: "var(--bg-primary)",
                            borderRadius: "6px",
                            border: "1px solid var(--border-default)",
                            fontSize: "13px",
                            color: "var(--text-primary)",
                            lineHeight: 1.65,
                            maxHeight: "380px",
                            overflowY: "auto",
                            whiteSpace: "pre-wrap",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              marginBottom: "8px",
                              fontSize: "11px",
                              color: "var(--text-muted)",
                              textTransform: "uppercase",
                              fontWeight: 600,
                              letterSpacing: "0.04em",
                            }}
                          >
                            <span>Full Section Content ({sec.text_length} characters)</span>
                          </div>
                          {sec.content || sec.preview}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ textAlign: "center", padding: "40px", color: "var(--status-error)" }}>
              Could not load paper details.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
