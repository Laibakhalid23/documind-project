
from pathlib import Path

from pdf_service import extract_pdf_text
from chunker import chunk_pages
from embedding_service import (
    embed_documents,
    embed_sparse_documents,
)
from qdrant_service import (
    store_chunks,
    client,
    COLLECTION_NAME,
)


BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = BASE_DIR / "uploads"


def reindex_documents():
    pdf_files = list(UPLOAD_DIR.glob("*.pdf"))

    if not pdf_files:
        print("No PDF files found.")
        return

    total_stored = 0

    for pdf_file in pdf_files:

        # Extract original document ID from stored filename.
        document_id = pdf_file.name.split("_", 1)[0]

        print(f"\nProcessing: {pdf_file.name}")
        print(f"Document ID: {document_id}")

        # Extract page-wise text.
        pages = extract_pdf_text(str(pdf_file))

        # Rebuild chunks with the original document ID.
        chunks = chunk_pages(
            pages=pages,
            document_id=document_id,
            source_filename=pdf_file.name.split("_", 1)[1],
        )

        if not chunks:
            print("No text chunks found. Skipping.")
            continue

        texts = [chunk["text"] for chunk in chunks]

        # Generate dense embeddings.
        dense_embeddings = embed_documents(texts)

        # Generate sparse embeddings.
        sparse_embeddings = embed_sparse_documents(texts)

        # Store both vector types.
        stored = store_chunks(
            chunks,
            dense_embeddings,
            sparse_embeddings,
        )

        total_stored += stored

        print(f"Chunks generated: {len(chunks)}")
        print(f"Chunks stored: {stored}")

    print("\nRe-indexing completed.")
    print(f"Total chunks stored: {total_stored}")


if __name__ == "__main__":
    try:
        reindex_documents()
    finally:
        client.close()
