
import re
import pymupdf


MAX_PDF_PAGES = 500
MAX_EXTRACTED_TEXT_SIZE = 50 * 1024 * 1024  # 50 MB


def extract_pdf_text(pdf_path: str) -> list[dict]:
    """
    Extract text from a PDF while preserving page numbers.

    Raises:
        ValueError: If the PDF is invalid, encrypted, empty,
                    exceeds limits, or contains no extractable text.
    """

    pages = []
    total_text_size = 0

    try:
        with pymupdf.open(pdf_path) as document:

            if document.is_encrypted:
                raise ValueError(
                    "Password-protected PDFs are not supported."
                )

            if len(document) == 0:
                raise ValueError("The PDF contains no pages.")

            if len(document) > MAX_PDF_PAGES:
                raise ValueError(
                    f"PDF exceeds the maximum limit of "
                    f"{MAX_PDF_PAGES} pages."
                )

            for page_number, page in enumerate(document, start=1):
                page_text = page.get_text("text").strip()

                total_text_size += len(page_text.encode("utf-8"))

                if total_text_size > MAX_EXTRACTED_TEXT_SIZE:
                    raise ValueError(
                        "The extracted PDF text exceeds the allowed limit."
                    )

                if page_text:
                    pages.append({
                        "page": page_number,
                        "text": page_text,
                    })

            if not pages:
                raise ValueError(
                    "No extractable text was found in this PDF. "
                    "Scanned PDFs are not supported yet."
                )

            return pages

    except ValueError:
        raise

    except Exception as exc:
        raise ValueError(
            "The PDF is invalid, corrupted, or could not be processed."
        ) from exc


def _find_evidence_boxes_on_page(page, evidence: str) -> list[dict]:
    """
    Find bounding boxes for one evidence passage on an
    already-open PDF page.

    Returns normalized coordinates between 0 and 1.
    """

    if not evidence or not evidence.strip():
        return []

    page_width = page.rect.width
    page_height = page.rect.height

    if page_width <= 0 or page_height <= 0:
        return []

    def tokenize(text: str) -> list[str]:
        return re.findall(r"[\w]+", text.casefold())

    evidence_tokens = tokenize(evidence)

    if not evidence_tokens:
        return []

    # First, try PyMuPDF's direct text search.
    matches = page.search_for(evidence.strip())

    if matches:
        return [
            {
                "x": rect.x0 / page_width,
                "y": rect.y0 / page_height,
                "width": rect.width / page_width,
                "height": rect.height / page_height,
            }
            for rect in matches
        ]

    # Fallback: compare normalized tokens.
    # This helps when PDF formatting or line breaks differ.
    words = page.get_text("words")

    flattened_tokens = []

    for word_index, word in enumerate(words):
        for token in tokenize(word[4]):
            flattened_tokens.append((token, word_index))

    target_length = len(evidence_tokens)

    for start in range(
        len(flattened_tokens) - target_length + 1
    ):
        matched_tokens = flattened_tokens[
            start:start + target_length
        ]

        candidate = [
            token for token, _ in matched_tokens
        ]

        if candidate != evidence_tokens:
            continue

        # Preserve the original word order and remove duplicate indices.
        matched_indices = list(dict.fromkeys(
            word_index for _, word_index in matched_tokens
        ))

        matched_words = [
            words[index] for index in matched_indices
        ]

        # Group matched words by their PDF text line.
        line_groups = {}

        for word in matched_words:
            line_key = (word[5], word[6])
            line_groups.setdefault(line_key, []).append(word)

        boxes = []

        for line_words in line_groups.values():
            x0 = min(word[0] for word in line_words)
            y0 = min(word[1] for word in line_words)
            x1 = max(word[2] for word in line_words)
            y1 = max(word[3] for word in line_words)

            boxes.append({
                "x": x0 / page_width,
                "y": y0 / page_height,
                "width": (x1 - x0) / page_width,
                "height": (y1 - y0) / page_height,
            })

        return boxes

    return []


def find_evidence_boxes(
    pdf_path: str,
    page_number: int,
    evidence: str,
) -> list[dict]:
    """
    Find bounding boxes for one evidence passage.

    Returns normalized coordinates between 0 and 1.
    """

    try:
        with pymupdf.open(pdf_path) as document:

            if page_number < 1 or page_number > len(document):
                return []

            page = document[page_number - 1]

            return _find_evidence_boxes_on_page(
                page,
                evidence,
            )

    except Exception:
        return []


def find_multiple_evidence_boxes(
    pdf_path: str,
    page_number: int,
    evidence_passages: list[str],
) -> list[dict]:
    """
    Find bounding boxes for multiple separate evidence passages
    on the same PDF page.

    Each returned box includes a passage_index identifying
    which evidence passage it belongs to.
    """

    if not isinstance(evidence_passages, list):
        return []

    if not evidence_passages:
        return []

    all_boxes = []

    try:
        # Open the PDF only once for all evidence passages.
        with pymupdf.open(pdf_path) as document:

            if page_number < 1 or page_number > len(document):
                return []

            page = document[page_number - 1]

            for passage_index, passage in enumerate(evidence_passages):

                if not isinstance(passage, str) or not passage.strip():
                    continue

                boxes = _find_evidence_boxes_on_page(
                    page,
                    passage,
                )

                for box in boxes:
                    all_boxes.append({
                        **box,
                        "passage_index": passage_index,
                    })

        return all_boxes

    except Exception:
        return []
