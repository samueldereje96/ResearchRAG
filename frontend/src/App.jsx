import React, { useState, useEffect } from "react";
import { Sidebar } from "./components/layout/Sidebar";
import { ChatWorkspace } from "./components/chat/ChatWorkspace";
import { EvidenceDrawer } from "./components/evidence/EvidenceDrawer";
import { PapersLibrary } from "./components/papers/PapersLibrary";
import { BenchmarkDashboard } from "./components/benchmarks/BenchmarkDashboard";
import { GroundTruthPage } from "./components/benchmarks/GroundTruthPage";
import { CollectionsView } from "./components/collections/CollectionsView";
import { SettingsModal } from "./components/settings/SettingsModal";
import { api } from "./api/client";

export default function App() {
  // Navigation & Theme
  const [activeTab, setActiveTab] = useState("chat");
  const [theme, setTheme] = useState("light");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [papersFilter, setPapersFilter] = useState("");

  // System & Models
  const [systemStatus, setSystemStatus] = useState(null);
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState("llama3.1:8b");

  // Retrieval & Generation Parameters
  const [retrievalConfig, setRetrievalConfig] = useState({
    mode: "hybrid",
    rerank: false,
    fusion: "rrf",
    alpha: 0.6,
  });

  const [genParams, setGenParams] = useState({
    temperature: 0.1,
    top_k: 5,
    max_tokens: 2048,
  });

  // Chat History & Messages
  const [chatHistory, setChatHistory] = useState([
    {
      id: "session_default",
      title: "Audio Spectrogram Features",
      messages: [],
    },
  ]);
  const [currentChatId, setCurrentChatId] = useState("session_default");
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Evidence Drawer
  const [activeEvidence, setActiveEvidence] = useState(null);
  const [papersMap, setPapersMap] = useState({});

  // Apply Theme
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  // Initial Fetch of Health, Models, and Papers
  useEffect(() => {
    api
      .getHealth()
      .then((data) => setSystemStatus(data))
      .catch((err) => console.warn("Backend not yet reachable:", err));

    api
      .getModels()
      .then((data) => {
        if (data.models && data.models.length > 0) {
          setModels(data.models);
          setSelectedModel(data.default_model || data.models[0]);
        }
      })
      .catch((err) => console.warn("Could not fetch models:", err));

    api
      .getPapers()
      .then((data) => {
        const map = {};
        data.forEach((p) => {
          map[p.paper_id] = p;
        });
        setPapersMap(map);
      })
      .catch((err) => console.warn("Could not fetch papers catalog:", err));
  }, []);

  // Active Chat Session
  const currentChat = chatHistory.find((c) => c.id === currentChatId) || chatHistory[0];

  // Start New Chat
  const handleNewChat = () => {
    const newId = `session_${Date.now()}`;
    const newChat = {
      id: newId,
      title: "New Research Inquiry",
      messages: [],
    };
    setChatHistory([newChat, ...chatHistory]);
    setCurrentChatId(newId);
    setActiveTab("chat");
    setActiveEvidence(null);
  };

  // Delete Chat
  const handleDeleteChat = (chatId) => {
    const filtered = chatHistory.filter((c) => c.id !== chatId);
    setChatHistory(filtered);
    if (currentChatId === chatId) {
      if (filtered.length > 0) {
        setCurrentChatId(filtered[0].id);
      } else {
        handleNewChat();
      }
    }
  };

  // Send Message
  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const queryText = input.trim();
    setInput("");

    // Add user message to conversation
    const userMsg = { role: "user", content: queryText };
    const updatedMessages = [...currentChat.messages, userMsg];

    // Update session title on first message
    const isFirstMessage = currentChat.messages.length === 0;
    const placeholderTitle = isFirstMessage ? "Synthesizing..." : currentChat.title;

    setChatHistory((prev) =>
      prev.map((c) =>
        c.id === currentChat.id
          ? { ...c, title: placeholderTitle, messages: updatedMessages }
          : c
      )
    );

    // Asynchronously generate concise LLM title
    if (isFirstMessage) {
      const activeSessionId = currentChat.id;
      api
        .generateTitle(queryText, selectedModel)
        .then((res) => {
          if (res && res.title) {
            setChatHistory((prev) =>
              prev.map((c) =>
                c.id === activeSessionId ? { ...c, title: res.title } : c
              )
            );
          }
        })
        .catch(() => {
          setChatHistory((prev) =>
            prev.map((c) =>
              c.id === activeSessionId
                ? { ...c, title: queryText.slice(0, 28) + (queryText.length > 28 ? "..." : "") }
                : c
            )
          );
        });
    }

    setIsLoading(true);

    try {
      const response = await api.query({
        question: queryText,
        top_k: genParams.top_k,
        mode: retrievalConfig.mode,
        fusion: retrievalConfig.fusion,
        alpha: retrievalConfig.alpha,
        rerank: retrievalConfig.rerank,
        model: selectedModel,
        temperature: genParams.temperature,
        max_tokens: genParams.max_tokens,
      });

      const assistantMsg = {
        role: "assistant",
        content: response.answer,
        citations: response.citations,
        retrieved_chunks: response.retrieved_chunks,
        trace: {
          query: response.query,
          retrieval_mode: response.retrieval_mode,
          retrieval_time_ms: response.retrieval_time_ms,
          generation_time_ms: response.generation_time_ms,
          total_time_ms: response.total_time_ms,
          chunks_count: response.retrieved_chunks?.length || 0,
          model: response.model,
          tokens_generated: response.tokens_generated,
        },
      };

      setChatHistory((prev) =>
        prev.map((c) =>
          c.id === currentChat.id
            ? { ...c, messages: [...updatedMessages, assistantMsg] }
            : c
        )
      );
    } catch (err) {
      console.error(err);
      const errorMsg = {
        role: "assistant",
        content: `Error generating response: ${err.message}. Ensure the FastAPI backend and WSL Ollama are running.`,
      };
      setChatHistory((prev) =>
        prev.map((c) =>
          c.id === currentChat.id
            ? { ...c, messages: [...updatedMessages, errorMsg] }
            : c
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Click on citation badge [1], [2]
  const handleCitationClick = (passageId) => {
    const lastAssistant = [...currentChat.messages].reverse().find((m) => m.role === "assistant");
    if (!lastAssistant) return;

    const citation = lastAssistant.citations?.find((c) => c.passage_id === passageId);
    const chunk = lastAssistant.retrieved_chunks?.[passageId - 1] || {};

    if (citation || chunk) {
      const pid = citation?.paper_id || chunk?.paper_id;
      const meta = papersMap[pid] || null;

      setActiveEvidence({
        passage_id: passageId,
        paper_id: pid || "Unknown Paper",
        section_title: citation?.section_title || chunk?.section_title || "General",
        page: citation?.page || chunk?.page,
        text: chunk?.text || "Passage text preview unavailable.",
        score: citation?.score !== undefined ? citation.score : chunk?.score,
        retrieval_type: chunk?.retrieval_type || lastAssistant.trace?.retrieval_mode,
        original_rank: chunk?.original_rank,
        rerank_score: chunk?.rerank_score,
        paper_metadata: meta,
      });
    }
  };

  return (
    <div className="app-container">
      {/* 1. Left Sidebar */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onNewChat={handleNewChat}
        chatHistory={chatHistory}
        currentChatId={currentChatId}
        onSelectChat={setCurrentChatId}
        onDeleteChat={handleDeleteChat}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {/* 2. Main Workspace */}
      <main className="main-workspace">
        {activeTab === "chat" && (
          <ChatWorkspace
            messages={currentChat.messages}
            input={input}
            setInput={setInput}
            onSend={handleSend}
            isLoading={isLoading}
            onCitationClick={handleCitationClick}
            models={models}
            selectedModel={selectedModel}
            onSelectModel={setSelectedModel}
            retrievalConfig={retrievalConfig}
            onChangeRetrievalConfig={setRetrievalConfig}
            genParams={genParams}
            onChangeGenParams={setGenParams}
            onResetGenParams={() =>
              setGenParams({ temperature: 0.1, top_k: 5, max_tokens: 2048 })
            }
          />
        )}

        {activeTab === "papers" && (
          <PapersLibrary initialFilter={papersFilter} />
        )}

        {activeTab === "benchmarks" && (
          <BenchmarkDashboard
            onNavigateToGroundTruth={() => setActiveTab("ground_truth")}
            onTestQuestionInChat={(query) => {
              setInput(query);
              setActiveTab("chat");
            }}
          />
        )}

        {activeTab === "ground_truth" && (
          <GroundTruthPage
            onTestQuestionInChat={(query) => {
              setInput(query);
              setActiveTab("chat");
            }}
          />
        )}

        {activeTab === "collections" && (
          <CollectionsView
            onSelectCollection={(filterQuery) => {
              setPapersFilter(filterQuery);
              setActiveTab("papers");
            }}
          />
        )}
      </main>

      {/* 3. Right Evidence Drawer (keeps conversation visible!) */}
      {activeEvidence && (
        <EvidenceDrawer
          evidence={activeEvidence}
          onClose={() => setActiveEvidence(null)}
          onOpenPaper={(paperId) => {
            setActiveTab("papers");
          }}
        />
      )}

      {/* 4. Settings Popup Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        theme={theme}
        setTheme={setTheme}
        models={models}
        defaultModel={selectedModel}
        setDefaultModel={setSelectedModel}
        systemStatus={systemStatus}
      />
    </div>
  );
}
