import React, { useRef, useEffect } from "react";
import { Layers, BookOpen, CheckCircle2 } from "lucide-react";
import { MessageItem } from "./MessageItem";
import { ChatComposer } from "./ChatComposer";
import { SkeletonLoader } from "./SkeletonLoader";

const SUGGESTED_PROMPTS = [
  "What acoustic spectrogram features and data augmentation are applied to cough audio classification?",
  "What is the Coswara dataset and what sound modalities does it collect for COVID-19 diagnosis?",
  "How does the Audio Spectrogram Transformer (AST) process 2D audio spectrograms without convolution?",
  "What performance (AUC) did researchers achieve distinguishing COVID-19 coughs from asthma?",
];

export function ChatWorkspace({
  messages,
  input,
  setInput,
  onSend,
  isLoading,
  onCitationClick,
  models,
  selectedModel,
  onSelectModel,
  retrievalConfig,
  onChangeRetrievalConfig,
  genParams,
  onChangeGenParams,
  onResetGenParams,
  latestTokens,
}) {
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const composerProps = {
    input,
    setInput,
    onSend,
    isLoading,
    models,
    selectedModel,
    onSelectModel,
    retrievalConfig,
    onChangeRetrievalConfig,
    genParams,
    onChangeGenParams,
    onResetGenParams,
    latestTokens,
    historyLength: messages.length,
  };

  return (
    <div className="chat-container">
      {messages.length === 0 ? (
        <div className="chat-empty-hero">
          {/* 1. Top Greeting & Context */}
          <div className="hero-text-group">
            <h1 className="hero-heading">Let's dive into research</h1>
            <p className="hero-description">
              Ask deep scientific questions across 35 peer-reviewed papers on respiratory acoustics,
              cough sound classification, and clinical AI diagnostics. Every claim is strictly grounded with citations.
            </p>
            {/* Boxed Feature Highlights */}
            <div className="hero-features-box">
              <div className="hero-feature-item">
                <Layers size={13} strokeWidth={2} className="hero-feature-icon-svg" />
                <span className="hero-feature-text">Hybrid RRF Retrieval</span>
              </div>
              <div className="hero-feature-sep">·</div>
              <div className="hero-feature-item">
                <BookOpen size={13} strokeWidth={2} className="hero-feature-icon-svg" />
                <span className="hero-feature-text">35 Literature Papers</span>
              </div>
              <div className="hero-feature-sep">·</div>
              <div className="hero-feature-item">
                <CheckCircle2 size={13} strokeWidth={2} className="hero-feature-icon-svg" />
                <span className="hero-feature-text">Grounded Inline Citations</span>
              </div>
            </div>
          </div>

          {/* 2. Chat Box in the Center */}
          <div className="hero-composer-wrapper">
            <ChatComposer {...composerProps} />
          </div>

          {/* 3. Sample Chats at the Bottom */}
          <div className="hero-samples-group">
            <div className="hero-samples-label">Suggested research questions</div>
            <div className="hero-samples-grid">
              {SUGGESTED_PROMPTS.map((prompt, i) => (
                <button
                  key={i}
                  className="hero-sample-pill"
                  onClick={() => {
                    setInput(prompt);
                  }}
                >
                  <span className="hero-sample-quote">“</span>
                  <span className="hero-sample-text">{prompt}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Active Conversation Messages */}
          <div className="chat-messages">
            {messages.map((msg, index) => {
              const isStreamingEmpty =
                isLoading &&
                index === messages.length - 1 &&
                msg.role === "assistant" &&
                (!msg.content || msg.content.trim().length === 0);

              if (isStreamingEmpty) {
                return (
                  <div key={index} className="message-row message-row-assistant">
                    <div className="message-sender-line message-sender-assistant">
                      <span style={{ fontWeight: 600, color: "var(--text-primary)" }}>Research RAG</span>
                    </div>
                    <SkeletonLoader
                      retrievalMode={retrievalConfig?.mode}
                      retrievalTimeMs={msg?.trace?.retrieval_time_ms}
                    />
                  </div>
                );
              }

              return (
                <MessageItem
                  key={index}
                  message={msg}
                  onCitationClick={onCitationClick}
                />
              );
            })}

            <div ref={messagesEndRef} />
          </div>

          {/* Fixed Composer during chat */}
          <ChatComposer {...composerProps} />
        </>
      )}
    </div>
  );
}
