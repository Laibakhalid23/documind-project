
from search_service import search_document
from answer_service import generate_structured_answer
from qdrant_service import client

document_id = "2b779d78-6e84-4176-8a0d-bec29b8f98f6"

question = "Who was the president of Pakistan in 1990?"

try:
    # Step 1: Retrieve relevant chunks
    retrieved_chunks = search_document(
        question=question,
        document_id=document_id,
        limit=5,
    )

    print("Retrieved chunks:", len(retrieved_chunks))

    # Step 2: Generate a structured answer
    result = generate_structured_answer(
        question=question,
        retrieved_chunks=retrieved_chunks,
    )

    # Step 3: Display answer and citations
    print("\nANSWER:")
    print(result["answer"])

    print("\nCITATIONS:")
    for citation in result["citations"]:
        print(citation)

finally:
    client.close()
