
from search_service import search_document
from qdrant_service import client

document_id = "2b779d78-6e84-4176-8a0d-bec29b8f98f6"

try:
    results = search_document(
        question="What happens if an applicant scores below 70 percent?",
        document_id=document_id,
        limit=5,
    )

    if not results:
        print("No results found.")
    else:
        for i, result in enumerate(results, start=1):
            print(f"\nRank: {i}")
            print(f"Page: {result['page']}")
            print(f"Score: {result['score']:.4f}")
            print(f"Text:\n{result['text'][:500]}")

finally:
    client.close()
