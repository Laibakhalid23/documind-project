
import re
import uuid


def clean_text(text: str) -> str:
    """
    Clean extracted PDF text while preserving paragraph structure.
    """

    # Normalize line endings
    text = text.replace("\r\n", "\n").replace("\r", "\n")

    # Replace excessive spaces and tabs
    text = re.sub(r"[ \t]+", " ", text)

    # Normalize excessive blank lines
    text = re.sub(r"\n{3,}", "\n\n", text)

    return text.strip()

def generate_chunk_id(document_id: str, chunk_index: int) -> str:
    return str(uuid.uuid5(
        uuid.NAMESPACE_DNS,
        f"{document_id}:{chunk_index}"
    ))


def split_long_text(
    text: str,
    max_words: int = 500,
    overlap_words: int = 50
) -> list[str]:
    """
    Split long text into word-based chunks with overlap.
    """

    if max_words <= 0:
        raise ValueError("max_words must be greater than zero.")

    if overlap_words < 0 or overlap_words >= max_words:
        raise ValueError(
            "overlap_words must be non-negative and smaller than max_words."
        )

    words = text.split()

    if len(words) <= max_words:
        return [text]

    pieces = []
    start = 0

    while start < len(words):
        end = start + max_words

        piece = " ".join(words[start:end])

        if piece:
            pieces.append(piece)

        if end >= len(words):
            break

        start = end - overlap_words

    return pieces


def chunk_pages(
    pages: list[dict],
    document_id: str,
    source_filename: str,
    max_words: int = 500,
    overlap_paragraphs: int = 1
) -> list[dict]:
    """
    Convert page-level PDF text into structured chunks.

    Each chunk preserves:
    - Unique chunk ID
    - Document ID
    - Chunk index
    - Source page number
    - Source filename
    - Chunk text
    """

    if max_words <= 0:
        raise ValueError("max_words must be greater than zero.")

    if overlap_paragraphs < 0:
        raise ValueError("overlap_paragraphs cannot be negative.")

    chunks = []
    chunk_index = 0

    for page in pages:

        page_number = page["page"]
        text = clean_text(page.get("text", ""))

        if not text:
            continue

        # Split text into paragraphs using blank lines.
        paragraphs = [
            paragraph.strip()
            for paragraph in re.split(r"\n\s*\n", text)
            if paragraph.strip()
        ]

        processed_paragraphs = []

        # Split paragraphs that exceed the word limit.
        for paragraph in paragraphs:
            processed_paragraphs.extend(
                split_long_text(
                    paragraph,
                    max_words=max_words,
                    overlap_words=min(50, max_words - 1)
                )
            )

        current_paragraphs = []
        current_word_count = 0

        for paragraph in processed_paragraphs:

            paragraph_word_count = len(paragraph.split())

            if (
                current_paragraphs
                and current_word_count + paragraph_word_count > max_words
            ):
                chunks.append({
                    "chunk_id": generate_chunk_id(document_id, chunk_index),
                    "document_id": document_id,
                    "chunk_index": chunk_index,
                    "page": page_number,
                    "source": source_filename,
                    "text": "\n\n".join(current_paragraphs)
                })

                chunk_index += 1

                # Preserve the configured paragraph overlap,
                # but never allow the next chunk to exceed max_words.
                overlap = current_paragraphs[-overlap_paragraphs:] if overlap_paragraphs else []

                current_paragraphs = []
                current_word_count = 0

                for previous_paragraph in overlap:
                    previous_word_count = len(previous_paragraph.split())

                    if current_word_count + previous_word_count <= max_words:
                        current_paragraphs.append(previous_paragraph)
                        current_word_count += previous_word_count

            # If a paragraph cannot fit alongside overlap,
            # discard overlap rather than exceed the limit.
            if current_word_count + paragraph_word_count > max_words:
                current_paragraphs = []
                current_word_count = 0

            current_paragraphs.append(paragraph)
            current_word_count += paragraph_word_count

        # Store remaining paragraphs.
        if current_paragraphs:
            chunks.append({
                "chunk_id": generate_chunk_id(document_id, chunk_index),
                "document_id": document_id,
                "chunk_index": chunk_index,
                "page": page_number,
                "source": source_filename,
                "text": "\n\n".join(current_paragraphs)
            })

            chunk_index += 1

    return chunks
