import React from "react";
import {
  NotebookPen,
  MessageSquare,
  Library,
  Folder,
  ChartNoAxesCombined,
  FileCheck,
  Settings,
  Trash2,
} from "lucide-react";

export function Sidebar({
  activeTab,
  setActiveTab,
  onNewChat,
  chatHistory,
  currentChatId,
  onSelectChat,
  onDeleteChat,
  onOpenSettings,
}) {
  return (
    <aside className="sidebar">
      {/* Header with Brand - clicking starts a new chat */}
      <div
        className="sidebar-header"
        onClick={() => {
          onNewChat();
          setActiveTab("chat");
        }}
        title="Start a new chat (ResearchRAG)"
        style={{ cursor: "pointer", userSelect: "none" }}
      >
        <div className="sidebar-brand">
          <span className="sidebar-brand-mark">◈</span>
          <span className="sidebar-brand-title">ResearchRAG</span>
        </div>
      </div>

      {/* Navigation Sections */}
      <div className="sidebar-nav">
        {/* 1. PRIMARY WORKSPACE ACTIONS: New Chat, Papers, Collections, Benchmarks, Ground Truth */}
        <div className="nav-section">
          {/* New Chat as a clean, clickable nav-item with writing/notebook icon */}
          <div
            className="nav-item new-chat-nav-item"
            onClick={() => {
              onNewChat();
              setActiveTab("chat");
            }}
            title="Start a new research conversation"
            style={{ cursor: "pointer" }}
          >
            <div className="nav-item-left">
              <NotebookPen size={16} />
              <span style={{ fontWeight: 500 }}>New Chat</span>
            </div>
          </div>

          {/* Papers */}
          <div
            className={`nav-item ${activeTab === "papers" ? "active" : ""}`}
            onClick={() => setActiveTab("papers")}
            style={{ cursor: "pointer" }}
          >
            <div className="nav-item-left">
              <Library size={16} />
              <span>Papers</span>
            </div>
            <span className="nav-item-badge">35</span>
          </div>

          {/* Collections */}
          <div
            className={`nav-item ${activeTab === "collections" ? "active" : ""}`}
            onClick={() => setActiveTab("collections")}
            style={{ cursor: "pointer" }}
          >
            <div className="nav-item-left">
              <Folder size={16} />
              <span>Collections</span>
            </div>
          </div>

          {/* Benchmarks */}
          <div
            className={`nav-item ${activeTab === "benchmarks" ? "active" : ""}`}
            onClick={() => setActiveTab("benchmarks")}
            style={{ cursor: "pointer" }}
          >
            <div className="nav-item-left">
              <ChartNoAxesCombined size={16} />
              <span>Benchmarks</span>
            </div>
          </div>

          {/* Ground Truth */}
          <div
            className={`nav-item ${activeTab === "ground_truth" ? "active" : ""}`}
            onClick={() => setActiveTab("ground_truth")}
            style={{ cursor: "pointer" }}
            title="20 ground-truth verified benchmark evaluation questions"
          >
            <div className="nav-item-left">
              <FileCheck size={16} />
              <span>Ground Truth</span>
            </div>
            <span className="nav-item-badge">20</span>
          </div>
        </div>

        {/* 2. CHAT HISTORY (Placed after the main workspace items) */}
        <div className="nav-section" style={{ flex: 1, overflowY: "auto" }}>
          <div className="nav-section-title">Chat History</div>
          {chatHistory.length === 0 ? (
            <div style={{ padding: "8px 10px", fontSize: "12px", color: "var(--text-muted)" }}>
              No previous chats
            </div>
          ) : (
            chatHistory.map((chat) => (
              <div
                key={chat.id}
                className={`nav-item ${activeTab === "chat" && currentChatId === chat.id ? "active" : ""}`}
                onClick={() => {
                  setActiveTab("chat");
                  onSelectChat(chat.id);
                }}
                style={{ cursor: "pointer" }}
              >
                <div className="nav-item-left">
                  <MessageSquare size={14} />
                  <span title={chat.title}>{chat.title}</span>
                </div>
                {chatHistory.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteChat(chat.id);
                    }}
                    style={{ opacity: 0.5, padding: "2px" }}
                    title="Delete chat"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        {/* 3. SETTINGS (Without the 'System' label) */}
        <div className="nav-section" style={{ marginTop: "auto", borderTop: "1px solid var(--border-subtle)", paddingTop: "8px" }}>
          <div
            className="nav-item"
            onClick={onOpenSettings}
            style={{ cursor: "pointer" }}
          >
            <div className="nav-item-left">
              <Settings size={16} />
              <span>Settings</span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
