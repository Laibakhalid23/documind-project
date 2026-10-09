
import uuid

from qdrant_client import models

from embedding_service import embed_documents, embed_query
from qdrant_service import client, COLLECTION_NAME


# Sample document chunks
texts = [
    "Students can borrow books from the university library.",
    "Machine learning models learn patterns from training data.",
    "Students must return borrowed books before the due date."
]

# Generate embeddings for all document chunks
embeddings = embed_documents(texts)

# Insert document chunks into Qdrant
points = []

for index, (text, embedding) in enumerate(zip(texts, embeddings)):
    points.append(
        models.PointStruct(
            id=str(uuid.uuid4()),
            vector={"dense": embedding.tolist()},
            payload={
                "text": text,
                "chunk_index": index,
                "source": "test_document.pdf",
                "page": index + 1,
            },
        )
    )

client.upsert(
    collection_name=COLLECTION_NAME,
    points=points,
    wait=True,
)

print("Inserted", len(points), "document chunks into Qdrant.")


# Search using a natural-language question
query = "How can I get a book from the library?"

query_vector = embed_query(query)

results = client.query_points(
    collection_name=COLLECTION_NAME,
    query=query_vector,
    using="dense",
    limit=2,
).points

print("\nQuestion:", query)
print("\nRetrieved results:")

for result in results:
    print("\nScore:", round(result.score, 4))
    print("Text:", result.payload["text"])
    print("Page:", result.payload["page"])


client.close()