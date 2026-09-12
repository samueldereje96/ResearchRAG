"""
Hybrid Search Retriever combining Dense Semantic Vectors and Sparse BM25.
Supports both Reciprocal Rank Fusion (RRF) and Convex Linear Alpha Weighting.
"""

import logging
from pathlib import Path
from typing import List, Dict, Any, Optional

from .dense import DenseRetriever
from .sparse import BM25Retriever

logger = logging.getLogger("hybrid_retrieval")


class HybridRetriever:
    """
    Blends dense vector search (BAAI/bge-small-en-v1.5) with sparse keyword search (BM25).
    """

    def __init__(
        self,
        dense_index_prefix: Path,
        sparse_index_prefix: Path,
    ):
        self.dense_retriever = DenseRetriever(index_prefix=Path(dense_index_prefix))
        self.sparse_retriever = BM25Retriever(index_prefix=Path(sparse_index_prefix))

    def _fuse_rrf(
        self,
        dense_results: List[Dict[str, Any]],
        sparse_results: List[Dict[str, Any]],
        top_k: int = 5,
        rrf_k: int = 60,
    ) -> List[Dict[str, Any]]:
        """
        Reciprocal Rank Fusion:
        RRF(d) = sum_{m in {dense, sparse}} 1 / (rrf_k + rank_m(d))
        """
        chunk_map: Dict[str, Dict[str, Any]] = {}
        rrf_scores: Dict[str, float] = {}

        # Process dense ranks (1-indexed)
        for rank, item in enumerate(dense_results, 1):
            cid = item["chunk_id"]
            chunk_map[cid] = item
            rrf_scores[cid] = rrf_scores.get(cid, 0.0) + (1.0 / (rrf_k + rank))

        # Process sparse ranks (1-indexed)
        for rank, item in enumerate(sparse_results, 1):
            cid = item["chunk_id"]
            if cid not in chunk_map:
                chunk_map[cid] = item
            rrf_scores[cid] = rrf_scores.get(cid, 0.0) + (1.0 / (rrf_k + rank))

        # Sort descending by RRF score
        sorted_ids = sorted(rrf_scores.keys(), key=lambda x: rrf_scores[x], reverse=True)[:top_k]

        fused = []
        for cid in sorted_ids:
            record = dict(chunk_map[cid])
            record["score"] = rrf_scores[cid]
            record["retrieval_type"] = "hybrid_rrf"
            fused.append(record)

        return fused

    def _fuse_weighted(
        self,
        dense_results: List[Dict[str, Any]],
        sparse_results: List[Dict[str, Any]],
        top_k: int = 5,
        alpha: float = 0.6,
    ) -> List[Dict[str, Any]]:
        """
        Convex linear combination of min-max normalized scores:
        Score = alpha * norm(dense_score) + (1 - alpha) * norm(sparse_score)
        """
        chunk_map: Dict[str, Dict[str, Any]] = {}
        dense_scores: Dict[str, float] = {}
        sparse_scores: Dict[str, float] = {}

        for item in dense_results:
            cid = item["chunk_id"]
            chunk_map[cid] = item
            dense_scores[cid] = float(item["score"])

        for item in sparse_results:
            cid = item["chunk_id"]
            if cid not in chunk_map:
                chunk_map[cid] = item
            sparse_scores[cid] = float(item["score"])

        # Min-max normalization helper
        def min_max_norm(scores_dict: Dict[str, float]) -> Dict[str, float]:
            if not scores_dict:
                return {}
            vals = list(scores_dict.values())
            min_v, max_v = min(vals), max(vals)
            rng = max_v - min_v
            if rng == 0:
                return {k: 1.0 for k in scores_dict}
            return {k: (v - min_v) / rng for k, v in scores_dict.items()}

        norm_dense = min_max_norm(dense_scores)
        norm_sparse = min_max_norm(sparse_scores)

        fused_scores: Dict[str, float] = {}
        for cid in chunk_map:
            s_dense = norm_dense.get(cid, 0.0)
            s_sparse = norm_sparse.get(cid, 0.0)
            fused_scores[cid] = alpha * s_dense + (1.0 - alpha) * s_sparse

        sorted_ids = sorted(fused_scores.keys(), key=lambda x: fused_scores[x], reverse=True)[:top_k]

        fused = []
        for cid in sorted_ids:
            record = dict(chunk_map[cid])
            record["score"] = fused_scores[cid]
            record["retrieval_type"] = f"hybrid_weighted_alpha_{alpha:.2f}"
            fused.append(record)

        return fused

    def retrieve(
        self,
        query: str,
        top_k: int = 5,
        fusion: str = "rrf",
        alpha: float = 0.6,
        candidate_pool: int = 20,
        reranker: Optional[Any] = None,
    ) -> List[Dict[str, Any]]:
        """
        Executes hybrid retrieval over dense and sparse indices, with optional cross-encoder reranking.
        
        Args:
            query: User search query.
            top_k: Number of final results to return.
            fusion: 'rrf' (Reciprocal Rank Fusion) or 'weighted' (Normalized score blending).
            alpha: Weight for dense scores when using 'weighted' fusion (0.0 to 1.0).
            candidate_pool: Number of candidate chunks to fetch from each retriever.
            reranker: Optional CrossEncoderReranker instance. If provided, reranks candidate pool down to top_k.
        """
        dense_candidates = self.dense_retriever.retrieve(query, top_k=candidate_pool)
        sparse_candidates = self.sparse_retriever.retrieve(query, top_k=candidate_pool)

        pool_size = candidate_pool if reranker else top_k
        if fusion.lower() == "rrf":
            fused_candidates = self._fuse_rrf(dense_candidates, sparse_candidates, top_k=pool_size)
        elif fusion.lower() == "weighted":
            fused_candidates = self._fuse_weighted(dense_candidates, sparse_candidates, top_k=pool_size, alpha=alpha)
        else:
            raise ValueError(f"Unknown fusion strategy: '{fusion}'. Use 'rrf' or 'weighted'.")

        if reranker:
            return reranker.rerank(query, fused_candidates, top_k=top_k)

        return fused_candidates
