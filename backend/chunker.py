import re
import uuid


def clean_text(text: str) -> str:
    """
    Clean extracted PDF text while keeping paragraph structure.
    """

    # Normalize line endings
    text = text.replace("\r\n", "\n").replace("\r", "\n")

    # Remove excessive spaces/tabs
    text = re.sub(r"[ \t]+", " ", text)

    # Remove excessive blank lines
    text = re.sub(r"\n{3,}", "\n\n", text)

    return text.strip()


def split_long_text(text: str, max_words: int = 500, overlap_words: int = 50):
    """
    Split a very long piece of text into smaller word-based pieces.

    This is only used when a paragraph/section itself is too large.
    """

    words = text.split()

    if len(words) <= max_words:
        return [text]

    pieces = []

    start = 0

    while start < len(words):
        end = start + max_words

        piece = " ".join(words[start:end])

        if piece.strip():
            pieces.append(piece.strip())

        if end >= len(words):
            break

        start = end - overlap_words

    return pieces


def chunk_pages(
    pages,
    document_id: str,
    source_filename: str,
    max_words: int = 500,
    overlap_paragraphs: int = 1
):
    """
    Convert page-level PDF text into structured chunks.

    Each chunk keeps:
    - unique chunk ID
    - document ID
    - chunk index
    - page number
    - source filename
    - chunk text
    """

    chunks = []
    chunk_index = 0

    for page in pages:

        page_number = page["page"]
        text = clean_text(page["text"])

        if not text:
            continue

        # Split page into paragraphs.
        paragraphs = [
            paragraph.strip()
            for paragraph in re.split(r"\n\s*\n", text)
            if paragraph.strip()
        ]

        # If PDF extraction didn't preserve paragraph breaks,
        # treat the entire page as one piece.
        if not paragraphs:
            continue

        # First divide extremely long paragraphs.
        processed_paragraphs = []

        for paragraph in paragraphs:
            processed_paragraphs.extend(
                split_long_text(
                    paragraph,
                    max_words=max_words,
                    overlap_words=50
                )
            )

        current_paragraphs = []

        for paragraph in processed_paragraphs:

            current_word_count = sum(
                len(p.split())
                for p in current_paragraphs
            )

            paragraph_word_count = len(paragraph.split())

            # If adding this paragraph would exceed the limit,
            # create the current chunk first.
            if (
                current_paragraphs
                and current_word_count + paragraph_word_count > max_words
            ):
                chunk_text = "\n\n".join(current_paragraphs)

                chunks.append({
                    "chunk_id": str(uuid.uuid4()),
                    "document_id": document_id,
                    "chunk_index": chunk_index,
                    "page": page_number,
                    "source": source_filename,
                    "text": chunk_text
                })

                chunk_index += 1

                # Keep the last paragraph as overlap.
                current_paragraphs = current_paragraphs[
                    -overlap_paragraphs:
                ]

            current_paragraphs.append(paragraph)

        # Store remaining paragraphs on the page.
        if current_paragraphs:
            chunk_text = "\n\n".join(current_paragraphs)

            chunks.append({
                "chunk_id": str(uuid.uuid4()),
                "document_id": document_id,
                "chunk_index": chunk_index,
                "page": page_number,
                "source": source_filename,
                "text": chunk_text
            })

            chunk_index += 1

    return chunks