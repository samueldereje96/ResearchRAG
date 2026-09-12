import React, { useState, useRef, useEffect } from "react";
import { GitBranch, ChevronDown, Check } from "lucide-react";

const STRATEGIES = [
  {
    id: "hybrid",
    label: "Hybrid (RRF)",
    mode: "hybrid",
    rerank: false,
    desc: "Combines semantic vectors and BM25 lexical matching via Reciprocal Rank Fusion.",
  },
  {
    id: "hybrid_rerank",
    label: "Hybrid + Reranker",
    mode: "hybrid",
    rerank: true,
    desc: "Fetches top candidates via Hybrid RRF, then re-scores using a Cross-Encoder.",
  },
  {
    id: "dense",
    label: "Dense Semantic",
    mode: "dense",
    rerank: false,
    desc: "Bi-encoder semantic similarity using BAAI/bge-small-en-v1.5 embeddings.",
  },
  {
    id: "sparse",
    label: "BM25 Lexical",
    mode: "sparse",
    rerank: false,
    desc: "Exact keyword and scientific acronym search using BM25 Okapi.",
  },
];

export function RetrievalSelector({ config, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const currentStrategy =
    STRATEGIES.find((s) => s.mode === config.mode && s.rerank === config.rerank) ||
    STRATEGIES[0];

  return (
    <div style={{ position: "relative" }} ref={containerRef}>
      <button
        className="toolbar-btn"
        onClick={() => setIsOpen(!isOpen)}
        title="Select retrieval strategy"
      >
        <GitBranch size={13} />
        <span>{currentStrategy.label}</span>
        <ChevronDown size={12} />
      </button>

      {isOpen && (
        <div className="popover-menu" style={{ width: "260px" }}>
          <div
            style={{
              padding: "4px 8px 8px 8px",
              fontSize: "11px",
              fontWeight: 600,
              color: "var(--text-muted)",
              borderBottom: "1px solid var(--border-subtle)",
              marginBottom: "4px",
              textTransform: "uppercase",
              letterSpacing: "0.05em",
            }}
          >
            Retrieval Method
          </div>

          {STRATEGIES.map((strat) => {
            const isSelected =
              strat.mode === config.mode && strat.rerank === config.rerank;
            return (
              <div
                key={strat.id}
                className={`popover-item ${isSelected ? "active" : ""}`}
                onClick={() => {
                  onChange({ mode: strat.mode, rerank: strat.rerank });
                  setIsOpen(false);
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span className="popover-item-title">{strat.label}</span>
                  {isSelected && <Check size={13} />}
                </div>
                <span className="popover-item-desc">{strat.desc}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
