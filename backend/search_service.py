
from qdrant_client import models

from embedding_service import (
    embed_query,
    embed_sparse_query,
)

from qdrant_service import client, COLLECTION_NAME


def search_document(
    question: str,
    document_id: str,
    limit: int = 5,
) -> list[dict]:
    """
    Retrieve relevant chunks using hybrid dense and sparse search.
    Results are combined using Reciprocal Rank Fusion (RRF).
    """

    if not question.strip():
        raise ValueError("Question cannot be empty.")

    if not document_id.strip():
        raise ValueError("Document ID cannot be empty.")

    if limit <= 0:
        raise ValueError("Limit must be greater than zero.")

    # Generate dense and sparse query embeddings.
    dense_vector = embed_query(question)
    sparse_vector = embed_sparse_query(question)

    # Convert dense vector into a standard Python list.
    dense_vector = (
        dense_vector.tolist()
        if hasattr(dense_vector, "tolist")
        else list(dense_vector)
    )

    # Build document-specific filter.
    document_filter = models.Filter(
        must=[
            models.FieldCondition(
                key="document_id",
                match=models.MatchValue(value=document_id),
            )
        ]
    )

    # Perform hybrid retrieval using two prefetch searches.
    results = client.query_points(
        collection_name=COLLECTION_NAME,
        prefetch=[
            models.Prefetch(
                query=dense_vector,
                using="dense",
                filter=document_filter,
                limit=limit * 2,
            ),
            models.Prefetch(
                query=models.SparseVector(
                    indices=sparse_vector.indices.tolist(),
                    values=sparse_vector.values.tolist(),
                ),
                using="sparse",
                filter=document_filter,
                limit=limit * 2,
            ),
        ],
        query=models.FusionQuery(
            fusion=models.Fusion.RRF,
        ),
        limit=limit,
        with_payload=True,
    ).points

    return [
        {
            "chunk_id": str(result.id),
            "score": result.score,
            "text": (result.payload or {}).get("text", ""),
            "page": (result.payload or {}).get("page"),
            "source": (result.payload or {}).get("source"),
        }
        for result in results
    ]
