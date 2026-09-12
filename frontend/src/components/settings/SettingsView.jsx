import React from "react";
import { Settings, Moon, Sun, CheckCircle2, AlertTriangle } from "lucide-react";

export function SettingsView({
  theme,
  setTheme,
  models,
  defaultModel,
  setDefaultModel,
  retrievalMode,
  setRetrievalMode,
  systemStatus,
}) {
  return (
    <div style={{ flex: 1, overflowY: "auto", padding: "28px 36px", maxWidth: "760px", margin: "0 auto", width: "100%" }}>
      <div style={{ marginBottom: "24px" }}>
        <h1 style={{ fontSize: "20px", fontWeight: 600, color: "var(--text-primary)" }}>
          System Settings
        </h1>
        <div style={{ fontSize: "13px", color: "var(--text-secondary)", marginTop: "2px" }}>
          Workspace preferences, local engine configurations, and appearance
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
        {/* Appearance Section */}
        <div style={{ padding: "18px", border: "1px solid var(--border-default)", borderRadius: "8px", backgroundColor: "var(--bg-surface)" }}>
          <div style={{ fontSize: "14px", fontWeight: 600, color: "var(--text-primary)", marginBottom: "4px" }}>
            Appearance Theme
          </div>
          <div style={{ fontSize: "12.5px", color: "var(--text-secondary)", marginBottom: "14px" }}>
            Select your monochrome research workstation theme.
          </div>

          <div style={{ display: "flex", gap: "10px" }}>
            <button
              onClick={() => setTheme("light")}
              style={{
                flex: 1,
                padding: "12px",
                borderRadius: "6px",
                border: "1px solid",
                borderColor: theme === "light" ? "var(--text-primary)" : "var(--border-default)",
                backgroundColor: theme === "light" ? "var(--bg-secondary)" : "var(--bg-surface)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                fontSize: "13px",
                fontWeight: 500,
                color: "var(--text-primary)",
              }}
            >
              <Sun size={16} />
              <span>Light (Default)</span>
            </button>

            <button
              onClick={() => setTheme("dark")}
              style={{
                flex: 1,
                padding: "12px",
                borderRadius: "6px",
                border: "1px solid",
                borderColor: theme === "dark" ? "var(--text-primary)" : "var(--border-default)",
                backgroundColor: theme === "dark" ? "var(--bg-secondary)" : "var(--bg-surface)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                fontSize: "13px",
                fontWeight: 500,
                color: "var(--text-primary)",
              }}
            >
              <Moon size={16} />
              <span>True Black (Dark)</span>
            </button>
          </div>
        </div>

        {/* Model Defaults Section */}
        <div style={{ padding: "18px", border: "1px solid var(--border-default)", borderRadius: "8px", backgroundColor: "var(--bg-surface)" }}>
          <div style={{ fontSize: "14px", fontWeight: 600, color: "var(--text-primary)", marginBottom: "4px" }}>
            Default Generation Model
          </div>
          <div style={{ fontSize: "12.5px", color: "var(--text-secondary)", marginBottom: "12px" }}>
            Local model running on WSL Ollama to use for scientific evidence synthesis.
          </div>

          <select
            value={defaultModel}
            onChange={(e) => setDefaultModel(e.target.value)}
            style={{
              width: "100%",
              padding: "8px 12px",
              borderRadius: "6px",
              border: "1px solid var(--border-default)",
              backgroundColor: "var(--bg-secondary)",
              fontSize: "13px",
              color: "var(--text-primary)",
            }}
          >
            {models?.map((m) => (
              <option key={m} value={m}>
                {m} (WSL2 Ollama)
              </option>
            ))}
          </select>
        </div>

        {/* System Diagnostics Section */}
        <div style={{ padding: "18px", border: "1px solid var(--border-default)", borderRadius: "8px", backgroundColor: "var(--bg-surface)" }}>
          <div style={{ fontSize: "14px", fontWeight: 600, color: "var(--text-primary)", marginBottom: "4px" }}>
            System & Engine Diagnostics
          </div>
          <div style={{ fontSize: "12.5px", color: "var(--text-secondary)", marginBottom: "12px" }}>
            Connection status of backend components and indices.
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "13px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: "var(--text-secondary)" }}>FastAPI Backend (Port 8000)</span>
              <span style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--status-success)" }}>
                <CheckCircle2 size={14} />
                <span>Online</span>
              </span>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: "var(--text-secondary)" }}>Ollama Engine (WSL2 Port 11434)</span>
              <span style={{ display: "flex", alignItems: "center", gap: "6px", color: systemStatus?.ollama_connected ? "var(--status-success)" : "var(--status-warning)" }}>
                {systemStatus?.ollama_connected ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
                <span>{systemStatus?.ollama_connected ? "Connected" : "Disconnected"}</span>
              </span>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: "var(--text-secondary)" }}>Curated Literature Index</span>
              <span style={{ fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>
                35 Papers · 2,144 Sections
              </span>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: "var(--text-secondary)" }}>Embedding Model</span>
              <span style={{ fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>
                BAAI/bge-small-en-v1.5 (ONNX)
              </span>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: "var(--text-secondary)" }}>Lexical Inverted Index</span>
              <span style={{ fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>
                BM25Okapi (k1=1.5, b=0.75)
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
