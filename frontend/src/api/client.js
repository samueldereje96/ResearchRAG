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

  // End-to-End RAG Query
  query: (payload) =>
    request("/api/query", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // Benchmark Evaluation Summary
  getBenchmarkSummary: () => request("/api/benchmark/summary"),

  // LLM Chat Title Generation
  generateTitle: (query, model) =>
    request("/api/chat/title", {
      method: "POST",
      body: JSON.stringify({ query, model }),
    }),
};
