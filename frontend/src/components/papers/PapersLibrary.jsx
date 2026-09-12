import React, { useState, useEffect } from "react";
import { Search, ExternalLink, FileText, ChevronRight, X } from "lucide-react";
import { api } from "../../api/client";
import { PaperDetailModal } from "./PaperDetailModal";

export function PapersLibrary({ initialFilter = "" }) {
  const [papers, setPapers] = useState([]);
  const [search, setSearch] = useState(initialFilter || "");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedPaperId, setSelectedPaperId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (initialFilter !== undefined) {
      setSearch(initialFilter);
    }
  }, [initialFilter]);

  useEffect(() => {
    setIsLoading(true);
    const catParam = selectedCategory === "all" ? "" : selectedCategory;
    api
      .getPapers(search, catParam)
      .then((data) => {
        setPapers(data);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setIsLoading(false);
      });
  }, [search, selectedCategory]);

  return (
    <div className="page-scroll-container">
      <div className="page-content-wrapper">
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "20px" }}>
          <div>
            <h1 style={{ fontSize: "22px", fontWeight: 700, color: "var(--text-primary)", letterSpacing: "-0.03em" }}>
              Papers Library
            </h1>
            <div style={{ fontSize: "13px", color: "var(--text-secondary)", marginTop: "2px" }}>
              Curated research literature in AI-based respiratory acoustics and cough detection
            </div>
          </div>
          <span style={{ fontSize: "12.5px", fontFamily: "var(--font-mono)", color: "var(--text-muted)" }}>
            {papers.length} papers indexed
          </span>
        </div>

        {/* Filter & Search Bar */}
        <div style={{ display: "flex", gap: "12px", alignItems: "center", marginBottom: "20px" }}>
          <div
            style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "8px 12px",
              border: "1px solid var(--border-default)",
              borderRadius: "6px",
              backgroundColor: "var(--bg-surface)",
            }}
          >
            <Search size={15} color="var(--text-muted)" />
            <input
              type="text"
              placeholder="Search papers by title, author, or keyword (e.g. transformer, covid)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: "100%", fontSize: "13.5px" }}
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                style={{ color: "var(--text-muted)", cursor: "pointer", padding: "2px" }}
                title="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div style={{ display: "flex", gap: "6px" }}>
            {["all", "cough_detection", "respiratory_audio"].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                style={{
                  padding: "6px 12px",
                  borderRadius: "6px",
                  fontSize: "12.5px",
                  border: "1px solid",
                  borderColor: selectedCategory === cat ? "var(--text-primary)" : "var(--border-default)",
                  backgroundColor: selectedCategory === cat ? "var(--text-primary)" : "var(--bg-surface)",
                  color: selectedCategory === cat ? "var(--text-inverse)" : "var(--text-secondary)",
                  transition: "all var(--transition-fast)",
                }}
              >
                {cat === "all" ? "All" : cat.replace("_", " ")}
              </button>
            ))}
          </div>
        </div>

        {/* Paper List */}
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {isLoading ? (
            <div style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)", fontSize: "14px" }}>
              Loading papers catalog...
            </div>
          ) : papers.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)", fontSize: "14px" }}>
              No papers found matching "{search}".
            </div>
          ) : (
            papers.map((p) => (
              <div
                key={p.paper_id}
                onClick={() => setSelectedPaperId(p.paper_id)}
                style={{
                  padding: "14px 18px",
                  border: "1px solid var(--border-default)",
                  borderRadius: "8px",
                  backgroundColor: "var(--bg-surface)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "16px",
                  cursor: "pointer",
                  transition: "all var(--transition-fast)",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = "var(--border-strong)")}
                onMouseLeave={(e) => (e.currentTarget.style.borderColor = "var(--border-default)")}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: "4px", flex: 1 }}>
                  <div style={{ fontSize: "14.5px", fontWeight: 600, color: "var(--text-primary)", lineHeight: 1.35 }}>
                    {p.title}
                  </div>
                  <div style={{ fontSize: "12.5px", color: "var(--text-secondary)" }}>
                    {p.authors?.slice(0, 3).join(", ")}{p.authors?.length > 3 ? " et al." : ""} · {p.year}
                  </div>
                  <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
                    <span
                      style={{
                        fontSize: "11px",
                        padding: "1px 6px",
                        borderRadius: "4px",
                        backgroundColor: "var(--bg-secondary)",
                        color: "var(--text-muted)",
                        border: "1px solid var(--border-subtle)",
                        textTransform: "capitalize",
                      }}
                    >
                      {p.category?.replace("_", " ")}
                    </span>
                    {p.arxiv_id && (
                      <span style={{ fontSize: "11px", fontFamily: "var(--font-mono)", color: "var(--text-muted)" }}>
                        arXiv:{p.arxiv_id}
                      </span>
                    )}
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--text-muted)" }}>
                  <span style={{ fontSize: "12px" }}>Inspect</span>
                  <ChevronRight size={16} />
                </div>
              </div>
            ))
          )}
        </div>

        {/* Modal View */}
        {selectedPaperId && (
          <PaperDetailModal
            paperId={selectedPaperId}
            onClose={() => setSelectedPaperId(null)}
          />
        )}
      </div>
    </div>
  );
}
