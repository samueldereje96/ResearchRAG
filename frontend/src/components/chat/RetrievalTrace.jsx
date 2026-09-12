import React, { useState } from "react";
import { ChevronDown, ChevronRight, Waypoints } from "lucide-react";

export function RetrievalTrace({ trace }) {
  const [isOpen, setIsOpen] = useState(false);

  if (!trace) return null;

  const {
    query,
    retrieval_mode,
    retrieval_time_ms,
    generation_time_ms,
    total_time_ms,
    chunks_count,
    model,
    tokens_generated,
  } = trace;

  return (
    <div className="retrieval-trace">
      <button
        className="trace-toggle-btn"
        onClick={() => setIsOpen(!isOpen)}
        title="View internal retrieval pipeline trace"
      >
        <Waypoints size={13} />
        <span>Retrieval trace</span>
        {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
      </button>

      {isOpen && (
        <div className="trace-details">
          <div className="trace-item">
            <span className="trace-label">Retriever Strategy</span>
            <span className="trace-value">{retrieval_mode || "Hybrid (RRF)"}</span>
          </div>

          <div className="trace-item">
            <span className="trace-label">Retrieval Latency</span>
            <span className="trace-value">{retrieval_time_ms ? `${retrieval_time_ms.toFixed(1)} ms` : "—"}</span>
          </div>

          <div className="trace-item">
            <span className="trace-label">Generation Latency</span>
            <span className="trace-value">{generation_time_ms ? `${(generation_time_ms / 1000).toFixed(2)} s` : "—"}</span>
          </div>

          <div className="trace-item">
            <span className="trace-label">Generator Model</span>
            <span className="trace-value">{model || "Local Ollama"}</span>
          </div>

          <div className="trace-item">
            <span className="trace-label">Evidence Chunks</span>
            <span className="trace-value">{chunks_count || 5} retrieved</span>
          </div>

          {tokens_generated && (
            <div className="trace-item">
              <span className="trace-label">Tokens Generated</span>
              <span className="trace-value">{tokens_generated}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
