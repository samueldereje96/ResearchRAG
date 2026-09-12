import React, { useState } from "react";

export function ContextMeter({ input = "", topK = 5, historyLength = 0 }) {
  const [showTooltip, setShowTooltip] = useState(false);

  // Model context limit (default Ollama context window)
  const MAX_CONTEXT = 8192;

  // Approximate token counts
  const systemPromptTokens = 420;
  const passageTokens = (topK || 5) * 310;
  const inputTokens = Math.ceil((input?.length || 0) / 3.8);
  const historyTokens = (historyLength || 0) * 220;

  const currentTokens = Math.min(
    MAX_CONTEXT,
    systemPromptTokens + passageTokens + inputTokens + historyTokens
  );

  const percentage = Math.min(100, Math.max(1, Math.round((currentTokens / MAX_CONTEXT) * 100)));

  // Determine dynamic color based on thresholds: Green -> Yellow -> Red
  let statusColor = "#16a34a"; // Green (0-50%)
  let statusText = "Optimal factual density";
  if (percentage > 80) {
    statusColor = "#dc2626"; // Red (>80%)
    statusText = "High context saturation";
  } else if (percentage > 50) {
    statusColor = "#eab308"; // Yellow (51-80%)
    statusText = "Moderate context utilization";
  }

  // SVG circular geometry
  const radius = 9;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div
      style={{ position: "relative", display: "inline-flex", alignItems: "center" }}
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      <div
        className="context-meter-badge"
        style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          padding: "3px 8px",
          borderRadius: "6px",
          backgroundColor: "var(--bg-secondary)",
          border: "1px solid var(--border-default)",
          cursor: "pointer",
          fontSize: "12px",
          color: "var(--text-secondary)",
          userSelect: "none",
        }}
      >
        {/* Circular SVG Gauge */}
        <svg width="22" height="22" viewBox="0 0 24 24" style={{ transform: "rotate(-90deg)" }}>
          {/* Background track */}
          <circle
            cx="12"
            cy="12"
            r={radius}
            fill="none"
            stroke="var(--border-default)"
            strokeWidth="2.5"
          />
          {/* Foreground progress arc */}
          <circle
            cx="12"
            cy="12"
            r={radius}
            fill="none"
            stroke={statusColor}
            strokeWidth="2.5"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            style={{ transition: "stroke-dashoffset 0.35s ease, stroke 0.35s ease" }}
          />
        </svg>

        <span style={{ fontFamily: "var(--font-mono)", fontWeight: 600, color: statusColor, fontSize: "11.5px" }}>
          {percentage}%
        </span>
      </div>

      {/* Floating Detailed Breakdown Tooltip */}
      {showTooltip && (
        <div
          style={{
            position: "absolute",
            bottom: "calc(100% + 8px)",
            right: 0,
            width: "240px",
            backgroundColor: "var(--bg-surface)",
            border: "1px solid var(--border-default)",
            borderRadius: "8px",
            boxShadow: "0 8px 24px rgba(0, 0, 0, 0.12)",
            padding: "12px",
            zIndex: 150,
            fontSize: "12px",
            lineHeight: 1.45,
            pointerEvents: "none",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "6px" }}>
            <span style={{ fontWeight: 600, color: "var(--text-primary)" }}>Context Window</span>
            <span style={{ fontFamily: "var(--font-mono)", fontWeight: 600, color: statusColor }}>
              {percentage}%
            </span>
          </div>

          <div style={{ fontSize: "11.5px", color: "var(--text-secondary)", marginBottom: "8px" }}>
            <span style={{ fontFamily: "var(--font-mono)", fontWeight: 500, color: "var(--text-primary)" }}>
              {currentTokens.toLocaleString()}
            </span>{" "}
            / {MAX_CONTEXT.toLocaleString()} tokens
          </div>

          {/* Mini multi-segment progress bar */}
          <div
            style={{
              width: "100%",
              height: "4px",
              backgroundColor: "var(--border-default)",
              borderRadius: "2px",
              overflow: "hidden",
              marginBottom: "10px",
            }}
          >
            <div
              style={{
                width: `${percentage}%`,
                height: "100%",
                backgroundColor: statusColor,
                transition: "width 0.3s ease",
              }}
            />
          </div>

          {/* Breakdown */}
          <div style={{ display: "flex", flexDirection: "column", gap: "3px", fontSize: "11px", color: "var(--text-muted)" }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Retrieved Evidence ({topK} chunks):</span>
              <span style={{ fontFamily: "var(--font-mono)" }}>~{passageTokens} tok</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>System & Query:</span>
              <span style={{ fontFamily: "var(--font-mono)" }}>~{systemPromptTokens + inputTokens} tok</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Remaining Headroom:</span>
              <span style={{ fontFamily: "var(--font-mono)" }}>~{MAX_CONTEXT - currentTokens} tok</span>
            </div>
          </div>

          <div
            style={{
              marginTop: "8px",
              paddingTop: "6px",
              borderTop: "1px solid var(--border-subtle)",
              fontSize: "10.5px",
              color: statusColor,
              fontWeight: 500,
            }}
          >
            ● {statusText}
          </div>
        </div>
      )}
    </div>
  );
}
