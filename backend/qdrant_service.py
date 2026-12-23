import os
import logging
from pathlib import Path

from qdrant_client import QdrantClient, models


# --------------------------------------------------
# Configuration
# --------------------------------------------------

logger = logging.getLogger(__name__)

BASE_DIR = Path(__file__).resolve().parent
QDRANT_PATH = Path(
    os.getenv("DOCUMIND_QDRANT_PATH", str(BASE_DIR / "qdrant_data"))
)

QDRANT_PATH.mkdir(parents=True, exist_ok=True)

COLLECTION_NAME = "documind_chunks_hybrid"

DENSE_VECTOR_SIZE = 384
BATCH_SIZE = 64


# --------------------------------------------------
# Qdrant Client
# --------------------------------------------------

client = QdrantClient(path=str(QDRANT_PATH))


# --------------------------------------------------
# Collection Initialization
# --------------------------------------------------

def initialize_collection():
    """
    Create the collection with dense and sparse vector configurations.
    """

    if client.collection_exists(COLLECTION_NAME):
        return

    client.create_collection(
        collection_name=COLLECTION_NAME,
        vectors_config={
            "dense": models.VectorParams(
                size=DENSE_VECTOR_SIZE,
                distance=models.Distance.COSINE,
            )
        },
        sparse_vectors_config={
            "sparse": models.SparseVectorParams(
                modifier=models.Modifier.IDF
            )
        },
    )

    logger.info("Qdrant collection initialized: %s", COLLECTION_NAME)


# --------------------------------------------------
# Document Chunk Deletion
# --------------------------------------------------

def delete_document_chunks(document_id: str):
    """
    Delete all chunks belonging to a specific document.
    """

    if not client.collection_exists(COLLECTION_NAME):
        return

    client.delete(
        collection_name=COLLECTION_NAME,
        points_selector=models.Filter(
            must=[
                models.FieldCondition(
                    key="document_id",
                    match=models.MatchValue(value=document_id),
                )
            ]
        ),
        wait=True,
    )

    logger.info(
        "Deleted Qdrant chunks for document_id=%s",
        document_id,
    )


# --------------------------------------------------
# Store Document Chunks
# --------------------------------------------------

def store_chunks(
    chunks: list[dict],
    dense_embeddings: list,
    sparse_embeddings: list,
) -> int:
    """
    Store document chunks with dense and sparse embeddings.

    If storage fails, remove any chunks already stored
    for this document to avoid partial document records.
    """

    if not (
        len(chunks) == len(dense_embeddings) == len(sparse_embeddings)
    ):
        raise ValueError(
            "Each chunk must have corresponding dense and sparse embeddings."
        )

    if not chunks:
        return 0

    document_ids = {
        chunk["document_id"]
        for chunk in chunks
    }

    if len(document_ids) != 1:
        raise ValueError(
            "All chunks must belong to the same document."
        )

    document_id = next(iter(document_ids))

    initialize_collection()

    points = []

    for chunk, dense_embedding, sparse_embedding in zip(
        chunks,
        dense_embeddings,
        sparse_embeddings,
    ):

        dense_vector = (
            dense_embedding.tolist()
            if hasattr(dense_embedding, "tolist")
            else list(dense_embedding)
        )

        points.append(
            models.PointStruct(
                id=chunk["chunk_id"],
                vector={
                    "dense": dense_vector,
                    "sparse": models.SparseVector(
                        indices=sparse_embedding.indices.tolist(),
                        values=sparse_embedding.values.tolist(),
                    ),
                },
                payload={
                    "document_id": chunk["document_id"],
                    "chunk_index": chunk["chunk_index"],
                    "page": chunk["page"],
                    "source": chunk["source"],
                    "text": chunk["text"],
                },
            )
        )

    try:

        for start in range(0, len(points), BATCH_SIZE):

            batch = points[start:start + BATCH_SIZE]

            client.upsert(
                collection_name=COLLECTION_NAME,
                points=batch,
                wait=True,
            )

        logger.info(
            "Stored %s chunks for document_id=%s",
            len(points),
            document_id,
        )

        return len(points)

    except Exception:

        logger.exception(
            "Qdrant storage failed for document_id=%s. "
            "Attempting to remove partially stored chunks.",
            document_id,
        )

        try:
            delete_document_chunks(document_id)

        except Exception:
            logger.exception(
                "Failed to clean up Qdrant chunks for document_id=%s",
                document_id,
            )

        raise


# --------------------------------------------------
# Initialize Collection When Run Directly
# --------------------------------------------------

if __name__ == "__main__":

    initialize_collection()

    print(
        f"Qdrant collection '{COLLECTION_NAME}' is ready."
    )

    client.close()
