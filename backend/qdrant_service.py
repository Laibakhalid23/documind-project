
from qdrant_client import QdrantClient, models


def store_chunks(chunks, embeddings):
    """
    Store document chunks and their dense embeddings in Qdrant.
    """

    if len(chunks) != len(embeddings):
        raise ValueError(
            "Each document chunk must have a corresponding embedding."
        )

    if not chunks:
        return 0

    points = []

    for chunk, embedding in zip(chunks, embeddings):
        points.append(
            models.PointStruct(
                id=chunk["chunk_id"],
                vector={
                    "dense": embedding.tolist()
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

    # Insert in batches to keep memory usage manageable.
    batch_size = 64

    for start in range(0, len(points), batch_size):
        batch = points[start:start + batch_size]

        client.upsert(
            collection_name=COLLECTION_NAME,
            points=batch,
            wait=True,
        )

    return len(points)


# Local persistent database directory
QDRANT_PATH = "./qdrant_data"

# Collection name for document chunks
COLLECTION_NAME = "documind_chunks"

# Dense embedding model produces 384-dimensional vectors
DENSE_VECTOR_SIZE = 384


# Create one persistent local Qdrant client
client = QdrantClient(path=QDRANT_PATH)


def initialize_collection():
    """
    Create the document collection if it does not already exist.

    The collection supports:
    - Dense semantic search
    - Sparse keyword search for future hybrid retrieval
    """

    if client.collection_exists(COLLECTION_NAME):
        print(f"Collection '{COLLECTION_NAME}' already exists.")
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

    print(f"Collection '{COLLECTION_NAME}' created successfully.")


if __name__ == "__main__":
    initialize_collection()
    client.close()