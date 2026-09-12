"""
Cross-Encoder Reranker using FastEmbed (ONNX Runtime).
Performs deep bidirectional self-attention over (Query, Passage) pairs
to overcome the bi-encoder vector compression bottleneck.
"""

import logging
import time
from typing import List, Dict, Any

from fastembed.rerank.cross_encoder import TextCrossEncoder

logger = logging.getLogger("cross_encoder_reranker")

DEFAULT_RERANKER_MODEL = "Xenova/ms-marco-MiniLM-L-6-v2"


class CrossEncoderReranker:
    """
    Reranks candidate text chunks by evaluating query and document simultaneously.
    """

    def __init__(self, model_name: str = DEFAULT_RERANKER_MODEL):
        self.model_name = model_name
        logger.info(f"Loading CrossEncoder model: {model_name}...")
        self.model = TextCrossEncoder(model_name=model_name)

    def rerank(
        self,
        query: str,
        candidates: List[Dict[str, Any]],
        top_k: int = 5,
    ) -> List[Dict[str, Any]]:
        """
        Calculates cross-attention relevance scores for all candidate passages,
        attaches 'rerank_score', and returns top_k passages sorted descending.
        """
        if not candidates:
            return []

        texts = [c.get("text", "") for c in candidates]
        start_time = time.perf_counter()

        # Compute cross-encoder relevance logits
        scores = list(self.model.rerank(query, texts))
        elapsed_ms = (time.perf_counter() - start_time) * 1000.0
        logger.debug(f"Cross-encoder reranked {len(candidates)} candidates in {elapsed_ms:.2f} ms")

        # Associate scores and preserve original retriever ranks
        scored_candidates = []
        for orig_rank, (cand, score) in enumerate(zip(candidates, scores), 1):
            updated = dict(cand)
            updated["original_rank"] = orig_rank
            updated["original_score"] = cand.get("score")
            updated["rerank_score"] = float(score)
            updated["score"] = float(score)  # Updated primary score
            updated["retrieval_type"] = f"{cand.get('retrieval_type', 'retrieval')}+cross_encoder"
            scored_candidates.append(updated)

        # Sort descending by rerank score
        top_k = min(top_k, len(scored_candidates))
        ranked = sorted(scored_candidates, key=lambda x: x["rerank_score"], reverse=True)[:top_k]

        return ranked
