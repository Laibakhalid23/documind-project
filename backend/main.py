
from pathlib import Path
from uuid import uuid4
import re

import aiofiles
from fastapi import FastAPI, File, HTTPException, UploadFile

from pdf_service import extract_pdf_text
from chunker import chunk_pages
from embedding_service import embed_documents
from qdrant_service import store_chunks


app = FastAPI(title="DocuMind API")

BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = BASE_DIR / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

MAX_FILE_SIZE = 20 * 1024 * 1024  # 20 MB


@app.get("/")
def root():
    return {"message": "DocuMind API is running!"}


@app.post("/upload")
async def upload_pdf(file: UploadFile = File(...)):
    if not file.filename or Path(file.filename).suffix.lower() != ".pdf":
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are allowed.",
        )

    document_id = str(uuid4())
    safe_filename = re.sub(
        r"[^A-Za-z0-9._-]",
        "_",
        Path(file.filename).name,
    )

    # Use a unique stored filename to avoid overwriting uploads.
    stored_filename = f"{document_id}_{safe_filename}"
    file_path = UPLOAD_DIR / stored_filename

    total_bytes = 0

    try:
        # Save the uploaded file in bounded-size chunks.
        async with aiofiles.open(file_path, "wb") as buffer:
            while content := await file.read(1024 * 1024):
                total_bytes += len(content)

                if total_bytes > MAX_FILE_SIZE:
                    raise HTTPException(
                        status_code=413,
                        detail="PDF exceeds the 20 MB upload limit.",
                    )

                await buffer.write(content)

        if total_bytes == 0:
            raise HTTPException(
                status_code=400,
                detail="The uploaded file is empty.",
            )

        # Extract page-wise text from the PDF.
        pages = extract_pdf_text(str(file_path))

        # Build chunks while preserving source page metadata.
        chunks = chunk_pages(
            pages=pages,
            document_id=document_id,
            source_filename=safe_filename,
        )

        # Generate embeddings for the extracted chunks.
        texts = [chunk["text"] for chunk in chunks]
        embeddings = embed_documents(texts) if texts else []

        # Store vectors and their metadata in Qdrant.
        stored_chunks = store_chunks(chunks, embeddings)

        return {
            "document_id": document_id,
            "filename": safe_filename,
            "total_pages": len(pages),
            "total_chunks": len(chunks),
            "stored_chunks": stored_chunks,
            "message": "PDF processed successfully.",
        }

    except HTTPException:
        file_path.unlink(missing_ok=True)
        raise

    except Exception as exc:
        file_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=500,
            detail=f"PDF processing failed: {exc}",
        ) from exc

    finally:
        await file.close()