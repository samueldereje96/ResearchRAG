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
    num_ctx: 65536,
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

  // Start New Chat (guarded against duplicate empty chats)
  const handleNewChat = () => {
    if (currentChat && currentChat.messages.length === 0) {
      setActiveTab("chat");
      setActiveEvidence(null);
      return;
    }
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

    // Create assistant message shell
    const assistantMsg = {
      role: "assistant",
      content: "",
      citations: [],
      retrieved_chunks: [],
      trace: {
        query: queryText,
        retrieval_mode: retrievalConfig.mode,
        retrieval_time_ms: 0,
        generation_time_ms: 0,
        total_time_ms: 0,
        chunks_count: 0,
        model: selectedModel,
        tokens_generated: 0,
        prompt_tokens: 0,
        tokens_per_second: 0,
        is_streaming: true,
      },
    };

    setChatHistory((prev) =>
      prev.map((c) =>
        c.id === currentChat.id
          ? { ...c, title: placeholderTitle, messages: [...updatedMessages, assistantMsg] }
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

    const requestStartTime = performance.now();
    let firstTokenTime = null;
    let streamedTokensCount = 0;

    try {
      await api.streamQuery(
        {
          question: queryText,
          top_k: genParams.top_k,
          mode: retrievalConfig.mode,
          fusion: retrievalConfig.fusion,
          alpha: retrievalConfig.alpha,
          rerank: retrievalConfig.rerank,
          model: selectedModel,
          temperature: genParams.temperature,
          max_tokens: genParams.max_tokens,
          num_ctx: genParams.num_ctx || 65536,
        },
        {
          onEvidence: (evidenceData) => {
            assistantMsg.retrieved_chunks = evidenceData.retrieved_chunks || [];
            assistantMsg.trace.retrieval_time_ms =
              evidenceData.retrieval_time_ms || (performance.now() - requestStartTime);
            assistantMsg.trace.retrieval_mode = evidenceData.retrieval_mode || retrievalConfig.mode;
            assistantMsg.trace.chunks_count = evidenceData.retrieved_chunks?.length || 0;
            setChatHistory((prev) =>
              prev.map((c) => {
                if (c.id !== currentChat.id) return c;
                const msgs = [...c.messages];
                msgs[msgs.length - 1] = { ...assistantMsg };
                return { ...c, messages: msgs };
              })
            );
          },
          onToken: (delta, tokenData) => {
            assistantMsg.content += delta;
            streamedTokensCount = tokenData?.token_index || (streamedTokensCount + 1);
            if (!firstTokenTime) {
              firstTokenTime = performance.now();
            } else {
              const elapsedSec = (performance.now() - firstTokenTime) / 1000;
              if (elapsedSec > 0.05) {
                assistantMsg.trace.tokens_per_second = Number((streamedTokensCount / elapsedSec).toFixed(1));
              }
            }
            assistantMsg.trace.tokens_generated = streamedTokensCount;
            assistantMsg.trace.is_streaming = true;
            setChatHistory((prev) =>
              prev.map((c) => {
                if (c.id !== currentChat.id) return c;
                const msgs = [...c.messages];
                msgs[msgs.length - 1] = { ...assistantMsg };
                return { ...c, messages: msgs };
              })
            );
          },
          onDone: (doneData) => {
            assistantMsg.citations = doneData.citations || [];
            assistantMsg.content = doneData.answer || assistantMsg.content;
            assistantMsg.trace.total_time_ms = doneData.total_time_ms || (performance.now() - requestStartTime);
            assistantMsg.trace.generation_time_ms =
              doneData.generation_time_ms || (firstTokenTime ? (performance.now() - firstTokenTime) : 0);
            assistantMsg.trace.tokens_generated = doneData.tokens_generated || streamedTokensCount;
            assistantMsg.trace.prompt_tokens = doneData.prompt_tokens || 0;
            assistantMsg.trace.retrieval_time_ms =
              doneData.retrieval_time_ms || assistantMsg.trace.retrieval_time_ms;

            // Compute authoritative final tokens per second
            if (doneData.tokens_per_second && doneData.tokens_per_second > 0) {
              assistantMsg.trace.tokens_per_second = Number(doneData.tokens_per_second.toFixed(1));
            } else if (doneData.tokens_generated && doneData.generation_time_ms > 0) {
              assistantMsg.trace.tokens_per_second = Number(
                (doneData.tokens_generated / (doneData.generation_time_ms / 1000)).toFixed(1)
              );
            } else if (firstTokenTime && streamedTokensCount > 0) {
              const totalStreamSec = (performance.now() - firstTokenTime) / 1000;
              if (totalStreamSec > 0) {
                assistantMsg.trace.tokens_per_second = Number((streamedTokensCount / totalStreamSec).toFixed(1));
              }
            }

            assistantMsg.trace.is_streaming = false;
            setChatHistory((prev) =>
              prev.map((c) => {
                if (c.id !== currentChat.id) return c;
                const msgs = [...c.messages];
                msgs[msgs.length - 1] = { ...assistantMsg };
                return { ...c, messages: msgs };
              })
            );
            setIsLoading(false);
          },
          onError: (err) => {
            console.error("Streaming error:", err);
            assistantMsg.trace.is_streaming = false;
            assistantMsg.content = `Error generating response: ${err.message}. Ensure the FastAPI backend and Ollama are running.`;
            setChatHistory((prev) =>
              prev.map((c) => {
                if (c.id !== currentChat.id) return c;
                const msgs = [...c.messages];
                msgs[msgs.length - 1] = { ...assistantMsg };
                return { ...c, messages: msgs };
              })
            );
            setIsLoading(false);
          },
        }
      );
    } catch (err) {
      console.error(err);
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
        {activeTab === "chat" && (() => {
          const lastAssistant = [...currentChat.messages].reverse().find((m) => m.role === "assistant");
          const latestTokens = lastAssistant && lastAssistant.trace
            ? (lastAssistant.trace.tokens_generated || 0) + (lastAssistant.trace.prompt_tokens || 0)
            : null;

          return (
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
                setGenParams({ temperature: 0.1, top_k: 5, max_tokens: 2048, num_ctx: 65536 })
              }
              latestTokens={latestTokens}
            />
          );
        })()}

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
