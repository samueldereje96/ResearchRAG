/**
 * AntiGravity REST API Client connecting to FastAPI backend (port 8000).
 */

const API_BASE = "http://127.0.0.1:8000";

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  try {
    const res = await fetch(url, { ...options, headers });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.detail || `HTTP Error ${res.status}: ${res.statusText}`);
    }
    return await res.json();
  } catch (err) {
    console.error(`API Error on ${endpoint}:`, err);
    throw err;
  }
}

export const api = {
  // System Health
  getHealth: () => request("/api/health"),

  // Dynamic Model List
  getModels: () => request("/api/models"),

  // Paper Catalog & Details
  getPapers: (search = "", category = "") => {
    const params = new URLSearchParams();
    if (search) params.append("search", search);
    if (category) params.append("category", category);
    const queryStr = params.toString() ? `?${params.toString()}` : "";
    return request(`/api/papers${queryStr}`);
  },

  getPaper: (paperId) => request(`/api/papers/${paperId}`),

  // Inspection Retrieval
  retrieve: (payload) =>
    request("/api/retrieve", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // End-to-End RAG Query (Standard)
  query: (payload) =>
    request("/api/query", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // End-to-End Real-Time Streaming RAG Query (SSE)
  streamQuery: async (payload, { onEvidence, onToken, onDone, onError }) => {
    const url = `${API_BASE}/api/query/stream`;
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.detail || `Stream HTTP error ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop(); // keep incomplete tail

        for (const block of lines) {
          if (!block.trim()) continue;
          const eventMatch = block.match(/^event:\s*(\w+)/m);
          const dataMatch = block.match(/^data:\s*(.+)$/m);
          if (!dataMatch) continue;

          try {
            const data = JSON.parse(dataMatch[1]);
            const eventType = eventMatch ? eventMatch[1] : data.type;

            if (eventType === "evidence" && onEvidence) {
              onEvidence(data);
            } else if (eventType === "token" && onToken) {
              onToken(data.delta, data);
            } else if (eventType === "done" && onDone) {
              onDone(data);
            } else if (eventType === "error" && onError) {
              onError(new Error(data.error || "Streaming error"));
            }
          } catch (e) {
            console.warn("Failed to parse SSE line:", block, e);
          }
        }
      }
    } catch (err) {
      console.error("Stream Query Error:", err);
      if (onError) onError(err);
      throw err;
    }
  },

  // Benchmark Evaluation Summary
  getBenchmarkSummary: () => request("/api/benchmark/summary"),

  // LLM Chat Title Generation
  generateTitle: (query, model) =>
    request("/api/chat/title", {
      method: "POST",
      body: JSON.stringify({ query, model }),
    }),
};
