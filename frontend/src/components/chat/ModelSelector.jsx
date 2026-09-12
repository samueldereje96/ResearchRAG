import React, { useState, useRef, useEffect } from "react";
import { Cpu, ChevronDown, Check } from "lucide-react";

export function ModelSelector({ models, currentModel, onSelectModel }) {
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

  const displayModels = models && models.length > 0 ? models : ["llama3.1:8b", "qwen2.5:3b"];

  return (
    <div style={{ position: "relative" }} ref={containerRef}>
      <button
        className="toolbar-btn"
        onClick={() => setIsOpen(!isOpen)}
        title="Select generative LLM model"
      >
        <Cpu size={13} />
        <span>{currentModel || "llama3.1:8b"}</span>
        <ChevronDown size={12} />
      </button>

      {isOpen && (
        <div className="popover-menu" style={{ width: "220px", maxHeight: "300px", overflowY: "auto" }}>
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
            Local Ollama Models
          </div>

          {displayModels.map((modelName) => {
            const isSelected = modelName === currentModel;
            return (
              <div
                key={modelName}
                className={`popover-item ${isSelected ? "active" : ""}`}
                onClick={() => {
                  onSelectModel(modelName);
                  setIsOpen(false);
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span className="popover-item-title">{modelName}</span>
                  {isSelected && <Check size={13} />}
                </div>
                <span className="popover-item-desc">Local Ollama · GPU/CPU</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
