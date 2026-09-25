"""
Pydantic Request and Response Schemas for the FastAPI Backend.
"""

from typing import List, Dict, Any, Optional, Literal
from pydantic import BaseModel, Field


# ---------------------------------------------------------
# Health & Status Schemas
# ---------------------------------------------------------
class HealthResponse(BaseModel):
    status: str = Field(..., example="healthy")
    ollama_connected: bool = Field(..., example=True)
    papers_count: int = Field(..., example=35)
    chunks_count: int = Field(..., example=2144)
    active_indices: List[str] = Field(..., example=["section_dense", "section_sparse"])


class ModelsResponse(BaseModel):
    default_model: str = Field(..., example="llama3.1:8b")
    models: List[str] = Field(..., example=["llama3.1:8b", "qwen2.5:3b"])


# ---------------------------------------------------------
# Paper Catalog Schemas
# ---------------------------------------------------------
class PaperSummary(BaseModel):
    paper_id: str
    title: str
    authors: List[str]
    year: int
    venue: str
    arxiv_id: str
    category: str
    abstract: str
    url: Optional[str] = None


class SectionSummary(BaseModel):
    section_title: str
    text_length: int
    preview: str
    content: str = ""


class PaperDetail(BaseModel):
    paper_id: str
    title: str
    authors: List[str]
    year: int
    venue: str
    arxiv_id: str
    category: str
    abstract: str
    url: Optional[str] = None
    total_sections: int
    sections: List[SectionSummary]


# ---------------------------------------------------------
# Retrieval & RAG Query Schemas
# ---------------------------------------------------------
class RetrieveRequest(BaseModel):
    query: str = Field(..., min_length=2, example="What acoustic features are used in Coswara?")
    top_k: int = Field(5, ge=1, le=25, example=5)
    mode: Literal["dense", "sparse", "hybrid"] = Field("hybrid", example="hybrid")
    fusion: Literal["rrf", "weighted"] = Field("rrf", example="rrf")
    alpha: float = Field(0.6, ge=0.0, le=1.0, example=0.6)
    rerank: bool = Field(False, example=False)


class ChunkResult(BaseModel):
    chunk_id: str
    paper_id: str
    section_title: str
    text: str
    score: float
    retrieval_type: Optional[str] = None
    original_rank: Optional[int] = None
    page: Optional[int] = None


class RetrieveResponse(BaseModel):
    query: str
    retrieval_mode: str
    top_k: int
    retrieval_time_ms: float
    chunks: List[ChunkResult]


class CitationItem(BaseModel):
    passage_id: int
    paper_id: str
    section_title: str
    page: Optional[int] = None
    score: float


class QueryRequest(BaseModel):
    question: str = Field(..., min_length=2, example="What spectrogram features are extracted for cough detection?")
    top_k: int = Field(5, ge=1, le=20, example=5)
    mode: Literal["dense", "sparse", "hybrid"] = Field("hybrid", example="hybrid")
    fusion: Literal["rrf", "weighted"] = Field("rrf", example="rrf")
    alpha: float = Field(0.6, ge=0.0, le=1.0, example=0.6)
    rerank: bool = Field(False, example=False)
    model: Optional[str] = Field(None, example="llama3.1:8b")
    temperature: float = Field(0.1, ge=0.0, le=1.0, example=0.1)
    max_tokens: int = Field(1024, ge=64, le=4096, example=1024)
    num_ctx: int = Field(65536, ge=4096, le=262144, example=65536)


class TitleRequest(BaseModel):
    query: str = Field(..., min_length=1, example="How does AST process 2D audio?")
    model: Optional[str] = Field(None, example="llama3.1:8b")


class TitleResponse(BaseModel):
    title: str


class QueryResponse(BaseModel):
    query: str
    answer: str
    model: str
    retrieval_mode: str
    citations: List[CitationItem]
    retrieved_chunks: List[ChunkResult]
    retrieval_time_ms: float
    generation_time_ms: float
    total_time_ms: float
    tokens_generated: Optional[int] = None
    prompt_tokens: Optional[int] = None
    tokens_per_second: Optional[float] = None


# ---------------------------------------------------------
# Benchmark Schemas
# ---------------------------------------------------------
class BenchmarkStrategyResult(BaseModel):
    pipeline: str
    recall_at_1: float = Field(..., alias="recall@1")
    recall_at_3: float = Field(..., alias="recall@3")
    recall_at_5: float = Field(..., alias="recall@5")
    mrr: float
    mean_latency_ms: float

    class Config:
        populate_by_name = True


class BenchmarkQuestionItem(BaseModel):
    id: str
    question: str
    target_papers: List[str]
    category: str


class BenchmarkSummaryResponse(BaseModel):
    total_benchmark_questions: int
    results: List[BenchmarkStrategyResult]
    questions: Optional[List[BenchmarkQuestionItem]] = None
