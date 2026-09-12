import React from "react";
import {
  Plus,
  MessageSquare,
  Library,
  Folder,
  ChartNoAxesCombined,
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
      {/* Header */}
      <div className="sidebar-header">
        <div className="sidebar-brand">
          <span className="sidebar-brand-mark">◈</span>
          <span className="sidebar-brand-title">Research RAG</span>
        </div>
        <button
          className="new-chat-btn"
          onClick={onNewChat}
          title="Start a new research conversation"
        >
          <Plus size={16} />
          <span>New Chat</span>
        </button>
      </div>

      {/* Navigation Sections */}
      <div className="sidebar-nav">
        {/* CHAT SECTION */}
        <div className="nav-section">
          <div className="nav-section-title">Chat</div>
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
                  <MessageSquare size={15} />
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

        {/* RESEARCH SECTION */}
        <div className="nav-section">
          <div className="nav-section-title">Research</div>
          <div
            className={`nav-item ${activeTab === "papers" ? "active" : ""}`}
            onClick={() => setActiveTab("papers")}
          >
            <div className="nav-item-left">
              <Library size={16} />
              <span>Papers</span>
            </div>
            <span className="nav-item-badge">35</span>
          </div>

          <div
            className={`nav-item ${activeTab === "collections" ? "active" : ""}`}
            onClick={() => setActiveTab("collections")}
          >
            <div className="nav-item-left">
              <Folder size={16} />
              <span>Collections</span>
            </div>
          </div>

          <div
            className={`nav-item ${activeTab === "benchmarks" ? "active" : ""}`}
            onClick={() => setActiveTab("benchmarks")}
          >
            <div className="nav-item-left">
              <ChartNoAxesCombined size={16} />
              <span>Benchmarks</span>
            </div>
          </div>
        </div>

        {/* SYSTEM SECTION */}
        <div className="nav-section" style={{ marginTop: "auto" }}>
          <div className="nav-section-title">System</div>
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
