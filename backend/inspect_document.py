
from qdrant_service import client, COLLECTION_NAME
from qdrant_client import models

DOCUMENT_ID = "2b779d78-6e84-4176-8a0d-bec29b8f98f6"

try:
    results, _ = client.scroll(
        collection_name=COLLECTION_NAME,
        scroll_filter=models.Filter(
            must=[
                models.FieldCondition(
                    key="document_id",
                    match=models.MatchValue(value=DOCUMENT_ID),
                )
            ]
        ),
        limit=100,
        with_payload=True,
        with_vectors=False,
    )

    results.sort(
        key=lambda point: (
            point.payload["page"],
            point.payload["chunk_index"],
        )
    )

    print("Total chunks:", len(results))

    for point in results:
        payload = point.payload
        print(f"\n{'=' * 60}")
        print(f"Page: {payload['page']} | Chunk: {payload['chunk_index']}")
        print(payload["text"])

finally:
    client.close()
