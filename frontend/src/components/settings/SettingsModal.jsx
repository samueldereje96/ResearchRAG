import React, { useEffect } from "react";
import { X, Moon, Sun, CheckCircle2, Cpu, Sparkles } from "lucide-react";

export function SettingsModal({
  isOpen,
  onClose,
  theme,
  setTheme,
  models,
  defaultModel,
  setDefaultModel,
  systemStatus,
}) {
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === "Escape") onClose();
    }
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="settings-modal-backdrop" onClick={onClose}>
      <div className="settings-modal-popup" onClick={(e) => e.stopPropagation()}>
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
          <div style={{ fontSize: "15px", fontWeight: 600, color: "var(--text-primary)" }}>
            Settings
          </div>
          <button
            onClick={onClose}
            style={{
              padding: "4px",
              borderRadius: "4px",
              color: "var(--text-muted)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* Theme Option */}
          <div>
            <div style={{ fontSize: "13px", fontWeight: 500, color: "var(--text-primary)", marginBottom: "3px" }}>
              Theme
            </div>
            <div style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "10px" }}>
              Customize your workstation appearance
            </div>
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                onClick={() => setTheme("light")}
                style={{
                  flex: 1,
                  padding: "10px 14px",
                  borderRadius: "6px",
                  border: "1px solid",
                  borderColor: theme === "light" ? "var(--text-primary)" : "var(--border-default)",
                  backgroundColor: theme === "light" ? "var(--bg-secondary)" : "var(--bg-surface)",
                  color: "var(--text-primary)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "7px",
                  fontSize: "13px",
                  fontWeight: 500,
                  transition: "all var(--transition-fast)",
                }}
              >
                <Sun size={15} />
                <span>Light</span>
              </button>

              <button
                onClick={() => setTheme("dark")}
                style={{
                  flex: 1,
                  padding: "10px 14px",
                  borderRadius: "6px",
                  border: "1px solid",
                  borderColor: theme === "dark" ? "var(--text-primary)" : "var(--border-default)",
                  backgroundColor: theme === "dark" ? "var(--bg-secondary)" : "var(--bg-surface)",
                  color: "var(--text-primary)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "7px",
                  fontSize: "13px",
                  fontWeight: 500,
                  transition: "all var(--transition-fast)",
                }}
              >
                <Moon size={15} />
                <span>Dark</span>
              </button>
            </div>
          </div>

          {/* Default Model */}
          <div>
            <div style={{ fontSize: "13px", fontWeight: 500, color: "var(--text-primary)", marginBottom: "3px" }}>
              Default LLM Generator
            </div>
            <div style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "8px" }}>
              Active model for synthesizing grounded answers
            </div>
            <select
              value={defaultModel}
              onChange={(e) => setDefaultModel(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: "6px",
                border: "1px solid var(--border-default)",
                backgroundColor: "var(--bg-secondary)",
                fontSize: "13px",
                color: "var(--text-primary)",
              }}
            >
              {models?.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* System Diagnostics Info */}
          <div
            style={{
              padding: "12px 14px",
              borderRadius: "8px",
              backgroundColor: "var(--bg-secondary)",
              border: "1px solid var(--border-default)",
              display: "flex",
              flexDirection: "column",
              gap: "6px",
              fontSize: "12px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: "var(--text-muted)" }}>Literature Corpus</span>
              <span style={{ fontFamily: "var(--font-mono)", color: "var(--text-primary)", fontWeight: 500 }}>
                35 Papers · 2,144 Sections
              </span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: "var(--text-muted)" }}>Embedding Model</span>
              <span style={{ fontFamily: "var(--font-mono)", color: "var(--text-primary)", fontWeight: 500 }}>
                BAAI/bge-small-en-v1.5
              </span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: "var(--text-muted)" }}>FastAPI Backend</span>
              <span style={{ display: "flex", alignItems: "center", gap: "4px", color: "var(--status-success)" }}>
                <CheckCircle2 size={13} />
                <span>Online (Port 8000)</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
