import pymupdf
from pathlib import Path

from document_store import get_document

document_id = "33d8b303-e379-4eaa-b941-95475e0a37d7"

document = get_document(document_id)

if not document:
    print("Document not found!")
    raise SystemExit

upload_dir = Path(__file__).resolve().parent / "uploads"
matching_files = list(upload_dir.glob(f"{document_id}_*.pdf"))

if len(matching_files) != 1:
    print("PDF file not found or multiple files matched!")
    raise SystemExit

with pymupdf.open(matching_files[0]) as pdf:
    page = pdf[1]  # Page 2 (zero-based index)

    print("ACTUAL PDF TEXT ON PAGE 2:")
    print("=" * 60)
    print(page.get_text("text"))

    print("\nPDF WORDS:")
    print("=" * 60)
    print(page.get_text("words"))