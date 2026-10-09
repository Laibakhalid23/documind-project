from qdrant_service import client
from search_service import search_document


DOCUMENT_ID = "c222460d-4b7e-48a2-b8f8-07e3ac43bc07"

question = (
    "What features are provided for member management "
    "and book issue records?"
)

try:
    results = search_document(
        question=question,
        document_id=DOCUMENT_ID,
        limit=5,
    )

    print("Question:", question)
    print("Number of results:", len(results))

    for index, result in enumerate(results, start=1):
        print(f"\nResult {index}")
        print("Similarity score:", round(result["score"], 4))
        print("Source:", result["source"])
        print("Page:", result["page"])
        print("Text:", result["text"][:500])

finally:
    client.close()