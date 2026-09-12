import React, { useState, useRef, useEffect } from "react";
import { SlidersHorizontal } from "lucide-react";

export function ParameterPopover({ params, onChange, onReset }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div style={{ position: "relative" }} ref={containerRef}>
      <button
        className="toolbar-btn"
        onClick={() => setIsOpen(!isOpen)}
        title="Generation & Retrieval Parameters"
      >
        <SlidersHorizontal size={13} />
        <span>Parameters</span>
      </button>

      {isOpen && (
        <div className="popover-menu" style={{ width: "260px", right: 0, padding: "12px" }}>
          <div
            style={{
              fontSize: "12px",
              fontWeight: 600,
              color: "var(--text-primary)",
              marginBottom: "12px",
            }}
          >
            Generation Parameters
          </div>

          {/* Temperature */}
          <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginBottom: "14px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
              <span style={{ color: "var(--text-secondary)" }}>Temperature</span>
              <span style={{ fontFamily: "var(--font-mono)", fontWeight: 500 }}>
                {params.temperature.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min="0.0"
              max="1.0"
              step="0.05"
              value={params.temperature}
              onChange={(e) => onChange({ ...params, temperature: parseFloat(e.target.value) })}
              className="temperature-gradient-slider"
              title={`Temperature: ${params.temperature.toFixed(2)}`}
            />
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "10px", marginTop: "1px" }}>
              <span style={{ color: "#16a34a", fontWeight: 500 }}>Precise</span>
              <span style={{ color: "#ca8a04", fontWeight: 500 }}>Balanced</span>
              <span style={{ color: "#dc2626", fontWeight: 500 }}>Creative</span>
            </div>
            <span style={{ fontSize: "10.5px", color: "var(--text-muted)", marginTop: "2px" }}>
              Lower values enforce strict factual grounding; higher values encourage expressive synthesis.
            </span>
          </div>

          {/* Top-K Passages */}
          <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginBottom: "14px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
              <span style={{ color: "var(--text-secondary)" }}>Top-K Passages</span>
              <span style={{ fontFamily: "var(--font-mono)", fontWeight: 500 }}>
                {params.top_k}
              </span>
            </div>
            <input
              type="range"
              min="1"
              max="15"
              step="1"
              value={params.top_k}
              onChange={(e) => onChange({ ...params, top_k: parseInt(e.target.value, 10) })}
              style={{ width: "100%", accentColor: "var(--text-primary)", cursor: "pointer" }}
            />
          </div>

          {/* Max Tokens */}
          <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginBottom: "12px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
              <span style={{ color: "var(--text-secondary)" }}>Max Tokens</span>
              <span style={{ fontFamily: "var(--font-mono)", fontWeight: 500 }}>
                {params.max_tokens}
              </span>
            </div>
            <select
              value={params.max_tokens}
              onChange={(e) => onChange({ ...params, max_tokens: parseInt(e.target.value, 10) })}
              style={{
                padding: "6px",
                borderRadius: "5px",
                border: "1px solid var(--border-default)",
                backgroundColor: "var(--bg-secondary)",
                fontSize: "12px",
              }}
            >
              <option value="512">512 tokens (~350 words)</option>
              <option value="1024">1024 tokens (~700 words)</option>
              <option value="2048">2048 tokens (~1400 words)</option>
            </select>
          </div>

          {/* Reset */}
          <button
            onClick={() => {
              onReset();
              setIsOpen(false);
            }}
            style={{
              padding: "6px",
              fontSize: "11.5px",
              color: "var(--text-muted)",
              textAlign: "center",
              borderTop: "1px solid var(--border-subtle)",
              marginTop: "4px",
              width: "100%",
            }}
          >
            Reset to defaults
          </button>
        </div>
      )}
    </div>
  );
}
