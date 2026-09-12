import React from "react";
import { Folder, ChevronRight, FileText } from "lucide-react";

const RESEARCH_COLLECTIONS = [
  {
    id: "cough_covid",
    filterKey: "covid",
    title: "Cough-based COVID-19 Screening",
    count: 14,
    desc: "Crowdsourced databases, acoustic signatures, and triage algorithms (Coswara, COUGHVID, Cough Against COVID).",
  },
  {
    id: "acoustic_features",
    filterKey: "spectrogram",
    title: "Acoustic Feature Extraction & Representations",
    count: 9,
    desc: "Mel spectrograms, MFCCs, velocity/acceleration maps, and time-frequency signal processing.",
  },
  {
    id: "transformers",
    filterKey: "transformer",
    title: "Audio Transformers & Deep Learning",
    count: 6,
    desc: "Audio Spectrogram Transformer (AST), CoughViT, self-supervised representations, and attention hybrid models.",
  },
  {
    id: "sensors_hardware",
    filterKey: "ear",
    title: "Sensors & Continuous Monitoring Hardware",
    count: 6,
    desc: "Hearables (EarCough), smartwatch microphones, contact microphones, and privacy-preserving edge models.",
  },
];

export function CollectionsView({ onSelectCollection }) {
  return (
    <div
      className="page-scroll-container"
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "100%",
        padding: "40px 24px",
      }}
    >
      <div style={{ maxWidth: "860px", width: "100%" }}>
        {/* Header */}
        <div style={{ marginBottom: "28px", textAlign: "center" }}>
          <h1 style={{ fontSize: "24px", fontWeight: 700, color: "var(--text-primary)", letterSpacing: "-0.03em" }}>
            Research Collections
          </h1>
          <div style={{ fontSize: "14px", color: "var(--text-secondary)", marginTop: "4px" }}>
            Curated thematic literature groupings across the 35 respiratory acoustics papers
          </div>
        </div>

        {/* Grid of Collection Cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: "14px" }}>
          {RESEARCH_COLLECTIONS.map((col) => (
            <div
              key={col.id}
              onClick={() => onSelectCollection && onSelectCollection(col.filterKey)}
              style={{
                padding: "20px",
                border: "1px solid var(--border-default)",
                borderRadius: "10px",
                backgroundColor: "var(--bg-surface)",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
                cursor: "pointer",
                transition: "all var(--transition-fast)",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = "var(--border-strong)";
                e.currentTarget.style.transform = "translateY(-1px)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = "var(--border-default)";
                e.currentTarget.style.transform = "none";
              }}
              title={`Explore ${col.title} papers`}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "9px", fontSize: "15px", fontWeight: 600, color: "var(--text-primary)" }}>
                  <Folder size={17} color="var(--text-primary)" />
                  <span>{col.title}</span>
                </div>
                <span
                  style={{
                    fontSize: "11px",
                    fontFamily: "var(--font-mono)",
                    color: "var(--text-muted)",
                    padding: "2px 7px",
                    backgroundColor: "var(--bg-secondary)",
                    borderRadius: "4px",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  {col.count} papers
                </span>
              </div>
              <div style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: 1.5 }}>
                {col.desc}
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                  fontSize: "12px",
                  color: "var(--text-muted)",
                  marginTop: "4px",
                  fontWeight: 500,
                }}
              >
                <span>Filter papers</span>
                <ChevronRight size={13} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
