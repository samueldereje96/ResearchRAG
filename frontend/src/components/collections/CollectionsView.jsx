import React from "react";
import { Folder, FileText, ChevronRight } from "lucide-react";

const RESEARCH_COLLECTIONS = [
  {
    id: "cough_covid",
    title: "Cough-based COVID-19 Screening",
    count: 14,
    desc: "Crowdsourced databases, acoustic signatures, and triage algorithms (Coswara, COUGHVID, Cough Against COVID).",
  },
  {
    id: "acoustic_features",
    title: "Acoustic Feature Extraction & Representations",
    count: 9,
    desc: "Mel spectrograms, MFCCs, velocity/acceleration maps, and time-frequency signal processing.",
  },
  {
    id: "transformers",
    title: "Audio Transformers & Deep Learning",
    count: 6,
    desc: "Audio Spectrogram Transformer (AST), CoughViT, self-supervised representations, and attention hybrid models.",
  },
  {
    id: "sensors_hardware",
    title: "Sensors & Continuous Monitoring Hardware",
    count: 6,
    desc: "Hearables (EarCough), smartwatch microphones, contact microphones, and privacy-preserving edge models.",
  },
];

export function CollectionsView({ onSelectCollection }) {
  return (
    <div style={{ flex: 1, overflowY: "auto", padding: "28px 36px", maxWidth: "960px", margin: "0 auto", width: "100%" }}>
      <div style={{ marginBottom: "24px" }}>
        <h1 style={{ fontSize: "20px", fontWeight: 600, color: "var(--text-primary)" }}>
          Research Collections
        </h1>
        <div style={{ fontSize: "13px", color: "var(--text-secondary)", marginTop: "2px" }}>
          Curated thematic groupings across the 35 literature papers
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "14px" }}>
        {RESEARCH_COLLECTIONS.map((col) => (
          <div
            key={col.id}
            style={{
              padding: "18px",
              border: "1px solid var(--border-default)",
              borderRadius: "8px",
              backgroundColor: "var(--bg-surface)",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
              cursor: "pointer",
              transition: "all var(--transition-fast)",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.borderColor = "var(--border-strong)")}
            onMouseLeave={(e) => (e.currentTarget.style.borderColor = "var(--border-default)")}
            onClick={() => onSelectCollection && onSelectCollection(col.id)}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14.5px", fontWeight: 600 }}>
                <Folder size={16} />
                <span>{col.title}</span>
              </div>
              <span style={{ fontSize: "11.5px", fontFamily: "var(--font-mono)", color: "var(--text-muted)" }}>
                {col.count} papers
              </span>
            </div>
            <div style={{ fontSize: "12.5px", color: "var(--text-secondary)", lineHeight: 1.5 }}>
              {col.desc}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
