import React, { useRef, useEffect } from "react";
import { MessageItem } from "./MessageItem";
import { ChatComposer } from "./ChatComposer";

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
}) {
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  return (
    <div className="chat-container">
      {messages.length === 0 ? (
        <div className="chat-empty-state">
          <div className="empty-state-title">Research RAG</div>
          <div className="empty-state-subtitle">
            Ask questions across your scientific respiratory acoustics collection. Grounded with citations.
          </div>

          <div className="empty-state-tags">
            <span className="empty-state-tag">Hybrid Retrieval</span>
            <span className="empty-state-tag">35 Papers</span>
            <span className="empty-state-tag">Grounded Citations</span>
          </div>

          <div className="prompt-suggestions">
            {SUGGESTED_PROMPTS.map((prompt, i) => (
              <button
                key={i}
                className="suggestion-pill"
                onClick={() => {
                  setInput(prompt);
                }}
              >
                "{prompt}"
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="chat-messages">
          {messages.map((msg, index) => (
            <MessageItem
              key={index}
              message={msg}
              onCitationClick={onCitationClick}
            />
          ))}

          {isLoading && (
            <div className="message-row">
              <div className="message-sender">Research RAG</div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--text-muted)", fontSize: "13.5px" }}>
                <span className="spinner-dot" style={{ display: "inline-block", width: "6px", height: "6px", borderRadius: "50%", backgroundColor: "var(--text-primary)", animation: "pulse 1.2s infinite" }} />
                <span>Synthesizing evidence from scientific papers...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      )}

      {/* Composer */}
      <ChatComposer
        input={input}
        setInput={setInput}
        onSend={onSend}
        isLoading={isLoading}
        models={models}
        selectedModel={selectedModel}
        onSelectModel={onSelectModel}
        retrievalConfig={retrievalConfig}
        onChangeRetrievalConfig={onChangeRetrievalConfig}
        genParams={genParams}
        onChangeGenParams={onChangeGenParams}
        onResetGenParams={onResetGenParams}
      />
    </div>
  );
}
