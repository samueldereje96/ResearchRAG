import React from "react";
import { Layers } from "lucide-react";

export function SkeletonLoader({ retrievalMode = "Hybrid RRF", retrievalTimeMs = null }) {
  return (
    <div className="skeleton-message-card">
      {/* 1. Header status row */}
      <div className="skeleton-header-row">
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "7px",
            fontSize: "12px",
            color: "var(--text-muted)",
            fontWeight: 500,
          }}
        >
          <Layers size={13} style={{ opacity: 0.8 }} />
          <span>
            {retrievalTimeMs && retrievalTimeMs > 0
              ? `Retrieved literature passages in ${retrievalTimeMs.toFixed(0)} ms · Synthesizing response...`
              : "Searching 35 literature papers & synthesizing evidence..."}
          </span>
        </div>
      </div>

      {/* 2. Shimmering Evidence Candidate Badges */}
      <div className="skeleton-pills-row">
        <div className="skeleton-pill skeleton-shimmer" style={{ width: "155px" }} />
        <div className="skeleton-pill skeleton-shimmer" style={{ width: "135px" }} />
        <div className="skeleton-pill skeleton-shimmer" style={{ width: "170px" }} />
      </div>

      {/* 3. Shimmering Paragraph Lines */}
      <div className="skeleton-body-lines">
        <div className="skeleton-line skeleton-shimmer" style={{ width: "100%" }} />
        <div className="skeleton-line skeleton-shimmer" style={{ width: "94%" }} />
        <div className="skeleton-line skeleton-shimmer" style={{ width: "88%" }} />
        <div className="skeleton-line skeleton-shimmer" style={{ width: "96%", marginTop: "6px" }} />
        <div className="skeleton-line skeleton-shimmer" style={{ width: "92%" }} />
        <div className="skeleton-line skeleton-shimmer" style={{ width: "64%" }} />
      </div>
    </div>
  );
}
