import React, { useState, useEffect } from "react";
import {
  CheckCircle2,
  Search,
  BookOpen,
  ArrowRight,
  Filter,
  FileCheck,
  ExternalLink,
  Tag,
} from "lucide-react";
import { api } from "../../api/client";

export function GroundTruthPage({ onTestQuestionInChat }) {
  const [questions, setQuestions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    api
      .getBenchmarkSummary()
      .then((data) => {
        setQuestions(data?.questions || []);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error("Could not fetch ground truth questions:", err);
        setIsLoading(false);
      });
  }, []);

  const categories = [
    { id: "all", label: "All Questions", count: questions.length },
    { id: "architectures", label: "Architectures", count: questions.filter((q) => q.category === "architectures").length },
    { id: "datasets", label: "Datasets", count: questions.filter((q) => q.category === "datasets").length },
    { id: "clinical_metrics", label: "Clinical Metrics", count: questions.filter((q) => q.category === "clinical_metrics").length },
    { id: "feature_engineering", label: "Feature Engineering", count: questions.filter((q) => q.category === "feature_engineering").length },
    { id: "sensors", label: "Sensors & Hardware", count: questions.filter((q) => q.category === "sensors").length },
  ];

  const filteredQuestions = questions.filter((q) => {
    const matchesCategory = selectedCategory === "all" || q.category === selectedCategory;
    const matchesSearch =
      !searchQuery ||
      q.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.target_paper.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.id.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="page-scroll-container">
      <div className="page-content-wrapper">
        {/* Header */}
        <div style={{ marginBottom: "28px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              color: "var(--text-muted)",
              fontSize: "12px",
              textTransform: "uppercase",
              fontWeight: 600,
              letterSpacing: "0.05em",
              marginBottom: "4px",
            }}
          >
            <FileCheck size={15} />
            <span>Ground-Truth Verification Suite</span>
          </div>
          <h1
            style={{
              fontSize: "24px",
              fontWeight: 700,
              color: "var(--text-primary)",
              letterSpacing: "-0.03em",
            }}
          >
            Ground-Truth Evaluation Benchmark
          </h1>
          <p
            style={{
              fontSize: "13.5px",
              color: "var(--text-secondary)",
              marginTop: "4px",
              maxWidth: "760px",
              lineHeight: 1.5,
            }}
          >
            A curated collection of 20 verified scientific inquiries designed to stress-test dense semantic,
            sparse lexical, and hybrid reciprocal rank retrieval against ground-truth literature citations.
          </p>
        </div>

        {/* Top Summary Stats */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "14px",
            marginBottom: "28px",
          }}
        >
          <div
            style={{
              padding: "16px 20px",
              backgroundColor: "var(--bg-surface)",
              border: "1px solid var(--border-default)",
              borderRadius: "8px",
            }}
          >
            <div style={{ fontSize: "11.5px", color: "var(--text-muted)", fontWeight: 500, textTransform: "uppercase" }}>
              Total Questions
            </div>
            <div style={{ fontSize: "24px", fontWeight: 700, color: "var(--text-primary)", marginTop: "4px" }}>
              20
            </div>
            <div style={{ fontSize: "11.5px", color: "var(--text-secondary)", marginTop: "2px" }}>
              Ground-truth annotated
            </div>
          </div>

          <div
            style={{
              padding: "16px 20px",
              backgroundColor: "var(--bg-surface)",
              border: "1px solid var(--border-default)",
              borderRadius: "8px",
            }}
          >
            <div style={{ fontSize: "11.5px", color: "var(--text-muted)", fontWeight: 500, textTransform: "uppercase" }}>
              Scientific Domains
            </div>
            <div style={{ fontSize: "24px", fontWeight: 700, color: "var(--text-primary)", marginTop: "4px" }}>
              5
            </div>
            <div style={{ fontSize: "11.5px", color: "var(--text-secondary)", marginTop: "2px" }}>
              Architectures to hardware
            </div>
          </div>

          <div
            style={{
              padding: "16px 20px",
              backgroundColor: "var(--bg-surface)",
              border: "1px solid var(--border-default)",
              borderRadius: "8px",
            }}
          >
            <div style={{ fontSize: "11.5px", color: "var(--text-muted)", fontWeight: 500, textTransform: "uppercase" }}>
              Champion MRR
            </div>
            <div style={{ fontSize: "24px", fontWeight: 700, color: "var(--status-success)", marginTop: "4px" }}>
              1.000
            </div>
            <div style={{ fontSize: "11.5px", color: "var(--text-secondary)", marginTop: "2px" }}>
              Hybrid RRF Rank #1
            </div>
          </div>

          <div
            style={{
              padding: "16px 20px",
              backgroundColor: "var(--bg-surface)",
              border: "1px solid var(--border-default)",
              borderRadius: "8px",
            }}
          >
            <div style={{ fontSize: "11.5px", color: "var(--text-muted)", fontWeight: 500, textTransform: "uppercase" }}>
              Target Corpus
            </div>
            <div style={{ fontSize: "24px", fontWeight: 700, color: "var(--text-primary)", marginTop: "4px" }}>
              35 Papers
            </div>
            <div style={{ fontSize: "11.5px", color: "var(--text-secondary)", marginTop: "2px" }}>
              Respiratory diagnostics
            </div>
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "14px",
            marginBottom: "20px",
            padding: "16px",
            backgroundColor: "var(--bg-surface)",
            border: "1px solid var(--border-default)",
            borderRadius: "8px",
          }}
        >
          {/* Search Input */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              backgroundColor: "var(--bg-secondary)",
              border: "1px solid var(--border-default)",
              borderRadius: "6px",
              padding: "6px 12px",
            }}
          >
            <Search size={15} color="var(--text-muted)" />
            <input
              type="text"
              placeholder="Search benchmark question, topic, or target paper..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                flex: 1,
                background: "transparent",
                border: "none",
                outline: "none",
                fontSize: "13px",
                color: "var(--text-primary)",
              }}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                style={{
                  fontSize: "11px",
                  color: "var(--text-muted)",
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                Clear
              </button>
            )}
          </div>

          {/* Category Tabs */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
            <span style={{ fontSize: "11.5px", color: "var(--text-muted)", marginRight: "4px", display: "flex", alignItems: "center", gap: "4px" }}>
              <Filter size={12} />
              <span>Category:</span>
            </span>
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedCategory(c.id)}
                style={{
                  padding: "4px 10px",
                  borderRadius: "6px",
                  fontSize: "11.5px",
                  border: "1px solid",
                  borderColor: selectedCategory === c.id ? "var(--text-primary)" : "var(--border-default)",
                  backgroundColor: selectedCategory === c.id ? "var(--text-primary)" : "var(--bg-secondary)",
                  color: selectedCategory === c.id ? "var(--text-inverse)" : "var(--text-secondary)",
                  cursor: "pointer",
                  transition: "all var(--transition-fast)",
                }}
              >
                {c.label} ({c.count})
              </button>
            ))}
          </div>
        </div>

        {/* Questions List */}
        {isLoading ? (
          <div style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>
            Loading ground truth benchmark questions...
          </div>
        ) : filteredQuestions.length === 0 ? (
          <div style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)", backgroundColor: "var(--bg-surface)", border: "1px solid var(--border-default)", borderRadius: "8px" }}>
            No questions matched your search filter.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {filteredQuestions.map((q) => (
              <div
                key={q.id}
                style={{
                  padding: "18px 20px",
                  backgroundColor: "var(--bg-surface)",
                  border: "1px solid var(--border-default)",
                  borderRadius: "8px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  transition: "border-color var(--transition-fast)",
                }}
              >
                {/* Header row: ID, Category tag, Ground truth verified badge */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span
                      style={{
                        fontSize: "11px",
                        fontFamily: "var(--font-mono)",
                        fontWeight: 600,
                        color: "var(--text-muted)",
                        backgroundColor: "var(--bg-secondary)",
                        padding: "2px 6px",
                        borderRadius: "4px",
                        border: "1px solid var(--border-subtle)",
                      }}
                    >
                      {q.id.toUpperCase()}
                    </span>
                    <span
                      style={{
                        fontSize: "11px",
                        padding: "2px 8px",
                        borderRadius: "4px",
                        backgroundColor: "var(--bg-tertiary)",
                        color: "var(--text-secondary)",
                        textTransform: "capitalize",
                        fontWeight: 500,
                      }}
                    >
                      {q.category.replace("_", " ")}
                    </span>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "5px",
                      fontSize: "11.5px",
                      color: "var(--status-success)",
                      fontWeight: 500,
                    }}
                  >
                    <CheckCircle2 size={13} />
                    <span>Ground-Truth Annotated</span>
                  </div>
                </div>

                {/* Inquiry prompt */}
                <div
                  style={{
                    fontSize: "14.5px",
                    fontWeight: 600,
                    color: "var(--text-primary)",
                    lineHeight: 1.45,
                  }}
                >
                  "{q.question}"
                </div>

                {/* Target paper provenance & test action */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "12px",
                    paddingTop: "10px",
                    borderTop: "1px solid var(--border-subtle)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: "var(--text-secondary)" }}>
                    <BookOpen size={14} color="var(--text-muted)" />
                    <span>Target Paper:</span>
                    <span style={{ fontWeight: 600, color: "var(--text-primary)" }}>
                      {q.target_paper}
                    </span>
                  </div>

                  {onTestQuestionInChat && (
                    <button
                      onClick={() => onTestQuestionInChat(q.question)}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "5px 12px",
                        borderRadius: "6px",
                        fontSize: "12px",
                        fontWeight: 500,
                        backgroundColor: "var(--bg-secondary)",
                        border: "1px solid var(--border-default)",
                        color: "var(--text-primary)",
                        cursor: "pointer",
                        transition: "all var(--transition-fast)",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = "var(--text-primary)";
                        e.currentTarget.style.color = "var(--text-inverse)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = "var(--bg-secondary)";
                        e.currentTarget.style.color = "var(--text-primary)";
                      }}
                      title="Test this question in the chat workspace"
                    >
                      <span>Test in Chat</span>
                      <ArrowRight size={12} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
