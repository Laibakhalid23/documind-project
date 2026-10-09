from qdrant_client import models

from embedding_service import embed_query
from qdrant_service import client, COLLECTION_NAME

def search_document(
    question: str,
    document_id: str,
    limit: int = 5,
):
    """
    Retrieve relevant chunks from one uploaded document.
    """

    query_vector = embed_query(question)

    results = client.query_points(
        collection_name=COLLECTION_NAME,
        query=query_vector,
        using="dense",
        query_filter=models.Filter(
            must=[
                models.FieldCondition(
                    key="document_id",
                    match=models.MatchValue(value=document_id),
                )
            ]
        ),
        limit=limit,
        with_payload=True,
    ).points

    return [
        {
            "score": result.score,
            "text": result.payload["text"],
            "page": result.payload["page"],
            "source": result.payload["source"],
        }
        for result in results
    ]