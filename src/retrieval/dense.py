"""
Dense Vector Indexer and Retriever using FastEmbed (ONNX Runtime) and NumPy.

Implements bi-encoder semantic search over chunks using BAAI/bge-small-en-v1.5.
Vectors are L2-normalized upon encoding, allowing exact cosine similarity
to be evaluated via fast matrix-vector dot product in sub-millisecond time.
"""

import json
import logging
from pathlib import Path
from typing import List, Dict, Any, Optional, Tuple

import numpy as np
from fastembed import TextEmbedding

logger = logging.getLogger("dense_retrieval")

DEFAULT_MODEL = "BAAI/bge-small-en-v1.5"
# BGE-specific query instruction to maximize retrieval alignment
BGE_QUERY_INSTRUCTION = "Represent this sentence for searching relevant passages: "


class DenseIndexer:
    """
    Computes dense vector representations for text chunks and persists
    the embedding matrix alongside companion chunk metadata.
    """

    def __init__(self, model_name: str = DEFAULT_MODEL):
        self.model_name = model_name
        logger.info(f"Loading embedding model: {model_name}...")
        self.model = TextEmbedding(model_name=model_name)

    def build_index(
        self,
        chunks: List[Dict[str, Any]],
        output_prefix: Path,
        batch_size: int = 64,
    ) -> Tuple[np.ndarray, List[Dict[str, Any]]]:
        """
        Encodes a list of chunk dictionaries and writes:
        - {output_prefix}_embeddings.npy (Float32 matrix: N x D)
        - {output_prefix}_metadata.jsonl (Companion chunk metadata)
        """
        output_prefix.parent.mkdir(parents=True, exist_ok=True)
        texts = [c["text"] for c in chunks]

        logger.info(f"Encoding {len(texts)} chunks using {self.model_name}...")
        embeddings_iter = self.model.embed(texts, batch_size=batch_size)
        embeddings_list = list(embeddings_iter)
        embeddings = np.array(embeddings_list, dtype=np.float32)

        # Ensure unit L2 normalization for dot-product cosine similarity
        norms = np.linalg.norm(embeddings, axis=1, keepdims=True)
        norms[norms == 0] = 1.0
        embeddings = embeddings / norms

        # Save embeddings matrix
        npy_path = output_prefix.parent / f"{output_prefix.name}_embeddings.npy"
        np.save(npy_path, embeddings)

        # Save companion metadata JSONL
        meta_path = output_prefix.parent / f"{output_prefix.name}_metadata.jsonl"
        with open(meta_path, "w", encoding="utf-8") as f:
            for c in chunks:
                f.write(json.dumps(c, ensure_ascii=False) + "\n")

        logger.info(
            f"Saved dense index: {embeddings.shape[0]} vectors ({embeddings.shape[1]} dims) "
            f"to {npy_path} and {meta_path}"
        )
        return embeddings, chunks


class DenseRetriever:
    """
    Loads precomputed embedding matrices and performs fast exact cosine search.
    """

    def __init__(self, index_prefix: Path, model_name: str = DEFAULT_MODEL):
        self.index_prefix = index_prefix
        self.model_name = model_name

        npy_path = index_prefix.parent / f"{index_prefix.name}_embeddings.npy"
        meta_path = index_prefix.parent / f"{index_prefix.name}_metadata.jsonl"

        if not npy_path.exists() or not meta_path.exists():
            raise FileNotFoundError(
                f"Index files not found at {npy_path} or {meta_path}. Run indexing first."
            )

        # Load embedding matrix
        self.embeddings: np.ndarray = np.load(npy_path)

        # Load companion chunks
        self.chunks: List[Dict[str, Any]] = []
        with open(meta_path, "r", encoding="utf-8") as f:
            for line in f:
                if line.strip():
                    self.chunks.append(json.loads(line))

        if len(self.chunks) != self.embeddings.shape[0]:
            raise ValueError(
                f"Mismatch: {self.embeddings.shape[0]} embeddings vs {len(self.chunks)} chunk records."
            )

        logger.info(f"Loaded DenseRetriever with {len(self.chunks)} chunks from {index_prefix.name}")
        self.model = TextEmbedding(model_name=model_name)

    def retrieve(self, query: str, top_k: int = 5) -> List[Dict[str, Any]]:
        """
        Encodes query with BGE prompt instruction, computes cosine similarities,
        and returns the top_k most similar chunks with relevance scores.
        """
        formatted_query = f"{BGE_QUERY_INSTRUCTION}{query}"
        query_vec = list(self.model.embed([formatted_query]))[0].astype(np.float32)

        # Normalize query vector
        norm = np.linalg.norm(query_vec)
        if norm > 0:
            query_vec = query_vec / norm

        # Fast cosine similarity: matrix-vector dot product
        scores: np.ndarray = np.dot(self.embeddings, query_vec)

        # Top-K indices sorted descending
        top_k = min(top_k, len(self.chunks))
        top_indices = np.argsort(scores)[::-1][:top_k]

        results = []
        for idx in top_indices:
            chunk_data = dict(self.chunks[idx])
            chunk_data["score"] = float(scores[idx])
            results.append(chunk_data)

        return results
