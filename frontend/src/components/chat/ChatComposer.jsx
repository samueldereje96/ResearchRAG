import React, { useRef, useEffect } from "react";
import { ArrowUp } from "lucide-react";
import { RetrievalSelector } from "./RetrievalSelector";
import { ModelSelector } from "./ModelSelector";
import { ParameterPopover } from "./ParameterPopover";
import { ContextMeter } from "./ContextMeter";

export function ChatComposer({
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
  historyLength,
}) {
  const textareaRef = useRef(null);

  // Auto-grow textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 180)}px`;
    }
  }, [input]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (input.trim() && !isLoading) {
        onSend();
      }
    }
  };

  return (
    <div className="chat-composer-container">
      <div className="chat-composer">
        <textarea
          ref={textareaRef}
          className="composer-textarea"
          rows={1}
          placeholder="Ask a scientific research question (e.g. 'What acoustic features are used in Coswara?')..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isLoading}
        />

        <div className="composer-toolbar">
          <div className="toolbar-left">
            <RetrievalSelector
              config={retrievalConfig}
              onChange={onChangeRetrievalConfig}
            />

            <ModelSelector
              models={models}
              currentModel={selectedModel}
              onSelectModel={onSelectModel}
            />
          </div>

          <div className="toolbar-right">
            <ContextMeter
              input={input}
              topK={genParams?.top_k || 5}
              historyLength={historyLength || 0}
              maxContext={genParams?.num_ctx || 65536}
              onSelectMaxContext={(sz) => onChangeGenParams({ ...genParams, num_ctx: sz })}
              actualTokens={latestTokens}
            />

            <ParameterPopover
              params={genParams}
              onChange={onChangeGenParams}
              onReset={onResetGenParams}
            />

            <button
              className="send-btn"
              onClick={onSend}
              disabled={!input.trim() || isLoading}
              title="Submit scientific question (Enter)"
            >
              <ArrowUp size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
