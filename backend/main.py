import hashlib
import logging
import os
import re

from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

from uuid import UUID, uuid4

import aiofiles
import jwt
import tempfile

from fastapi import (
    Depends,
    FastAPI,
    File,
    HTTPException,
    Query,
    UploadFile,
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, EmailStr, Field
from pwdlib import PasswordHash

from pdf_service import (
    extract_pdf_text,
    find_multiple_evidence_boxes,
)

from chunker import chunk_pages

from qdrant_service import (
    store_chunks,
    delete_document_chunks,
)

from embedding_service import (
    embed_documents,
    embed_sparse_documents,
)

from search_service import search_document
from answer_service import generate_structured_answer

from document_store import (
    initialize_document_store,
    create_user,
    get_user_by_email,
    get_user_by_id,
    save_document,
    get_all_documents,
    get_document,
    get_document_by_hash,
    delete_document_metadata,
    DuplicateDocumentError,
    DuplicateUserError,
    update_user_name,
    update_user_password,
    create_notification,
    get_user_notifications,
    mark_notification_read,
    mark_all_notifications_read,
    delete_notification,
)

from storage_service import (
    is_cloud_storage_enabled,
    build_storage_path,
    upload_pdf as upload_pdf_to_storage,
    download_pdf as download_pdf_from_storage,
    delete_pdf as delete_pdf_from_storage,
)


# --------------------------------------------------
# Logging
# --------------------------------------------------

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# --------------------------------------------------
# Configuration
# --------------------------------------------------

UPLOAD_DIR = Path(
    os.getenv("DOCUMIND_UPLOAD_DIR", str(BASE_DIR / "uploads"))
)

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

MAX_FILE_SIZE = 20 * 1024 * 1024  # 20 MB
UPLOAD_CHUNK_SIZE = 1024 * 1024  # 1 MB

MAX_EVIDENCE_PASSAGES = 10
MAX_EVIDENCE_PASSAGE_LENGTH = 2000

SECRET_KEY = os.getenv("DOCUMIND_SECRET_KEY")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

password_hash = PasswordHash.recommended()
bearer_scheme = HTTPBearer(auto_error=False)


# --------------------------------------------------
# Request Models
# --------------------------------------------------

class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UpdateProfileRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


class AskRequest(BaseModel):
    question: str = Field(min_length=1, max_length=10000)
    document_id: str


class EvidenceLocationRequest(BaseModel):
    page: int
    evidence_passages: list[str]


# --------------------------------------------------
# Authentication Helpers
# --------------------------------------------------

def create_access_token(user_id: str) -> str:
    """
    Create a signed JWT access token for a user.
    """

    if not SECRET_KEY:
        raise RuntimeError(
            "DOCUMIND_SECRET_KEY is not configured."
        )

    expires_at = (
        datetime.now(timezone.utc)
        + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    )

    payload = {
        "sub": user_id,
        "exp": expires_at,
        "iat": datetime.now(timezone.utc),
    }

    return jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM,
    )


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(
        bearer_scheme
    ),
):
    """
    Validate the bearer token and return the authenticated user.
    """

    unauthorized = HTTPException(
        status_code=401,
        detail="Authentication required. Please log in.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if credentials is None or credentials.scheme.lower() != "bearer":
        raise unauthorized

    if not SECRET_KEY:
        logger.error("DOCUMIND_SECRET_KEY is not configured.")
        raise HTTPException(
            status_code=500,
            detail="Authentication is not configured.",
        )

    try:
        payload = jwt.decode(
            credentials.credentials,
            SECRET_KEY,
            algorithms=[ALGORITHM],
        )

        user_id = payload.get("sub")

        if not user_id or not isinstance(user_id, str):
            raise unauthorized

    except jwt.InvalidTokenError:
        raise unauthorized

    user = get_user_by_id(user_id)

    if not user:
        raise unauthorized

    return user


# --------------------------------------------------
# Application Startup
# --------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    initialize_document_store()

    if not SECRET_KEY:
        logger.warning(
            "DOCUMIND_SECRET_KEY is missing. "
            "Authentication endpoints will not work until it is configured."
        )

    logger.info("Document metadata database is ready.")

    yield


app = FastAPI(
    title="DocuMind API",
    lifespan=lifespan,
)


# --------------------------------------------------
# CORS
# --------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8080",
        "http://127.0.0.1:8080",
        "https://documind-project-wheat.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------
# Cleanup Helper
# --------------------------------------------------

def cleanup_failed_upload(
    file_path: Path,
    document_id: str,
    vectors_stored: bool,
):
    """
    Remove the uploaded file and any Qdrant chunks
    belonging to a failed upload.
    """

    file_path.unlink(missing_ok=True)

    if vectors_stored:
        try:
            delete_document_chunks(document_id)

        except Exception:
            logger.exception(
                "Failed to clean up Qdrant data for document_id=%s",
                document_id,
            )


def send_notification_safely(
    user_id: str,
    title: str,
    message: str,
    notification_type: str = "info",
):
    """
    Create a notification without interrupting the main operation
    if notification storage fails.
    """
    try:
        create_notification(
            user_id=user_id,
            title=title,
            message=message,
            notification_type=notification_type,
        )
    except Exception:
        logger.exception(
            "Failed to create notification for user_id=%s",
            user_id,
        )


# --------------------------------------------------
# Document ID Validation
# --------------------------------------------------

def validate_document_id(document_id: str) -> str:
    """
    Validate and normalize a document UUID.
    """

    try:
        validated_id = str(UUID(document_id))

        if validated_id != document_id:
            raise ValueError("Invalid UUID format.")

        return validated_id

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail="Invalid document ID.",
        ) from exc


# --------------------------------------------------
# Health Check
# --------------------------------------------------

@app.get("/")
def root():
    return {"message": "DocuMind API is running!"}


# --------------------------------------------------
# Register
# --------------------------------------------------

@app.post("/auth/register", status_code=201)
def register_user(request: RegisterRequest):
    """
    Register a new user account.
    """

    normalized_name = request.name.strip()

    if len(normalized_name) < 2:
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid name.",
        )

    try:
        hashed_password = password_hash.hash(request.password)

        user = create_user(
            name=normalized_name,
            email=str(request.email),
            password_hash=hashed_password,
        )

        logger.info(
            "New user registered: user_id=%s",
            user["user_id"],
        )

        return {
            "message": "Account created successfully.",
            "user": user,
        }

    except DuplicateUserError as exc:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists.",
        ) from exc

    except Exception:
        logger.exception("User registration failed.")

        raise HTTPException(
            status_code=500,
            detail="Unable to create your account. Please try again.",
        )


# --------------------------------------------------
# Login
# --------------------------------------------------

@app.post("/auth/login")
def login_user(request: LoginRequest):
    """
    Verify credentials and return a JWT access token.
    """

    user = get_user_by_email(str(request.email))

    # Use the same response for unknown email and incorrect password.
    if not user or not password_hash.verify(
        request.password,
        user["password_hash"],
    ):
        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = create_access_token(user["user_id"])

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "expires_in": ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        "user": {
            "user_id": user["user_id"],
            "name": user["name"],
            "email": user["email"],
            "created_at": user["created_at"],
        },
    }


# --------------------------------------------------
# Current User
# --------------------------------------------------

@app.get("/auth/me")
def get_authenticated_user(
    current_user: dict = Depends(get_current_user),
):
    """
    Return the currently authenticated user's profile.
    """

    return {"user": current_user}


# --------------------------------------------------
# Update User Profile
# --------------------------------------------------

@app.put("/auth/profile")
def update_profile(
    request: UpdateProfileRequest,
    current_user: dict = Depends(get_current_user),
):
    normalized_name = request.name.strip()

    if len(normalized_name) < 2:
        raise HTTPException(
            status_code=400,
            detail="Name must contain at least 2 characters.",
        )

    try:
        updated = update_user_name(
            user_id=current_user["user_id"],
            name=normalized_name,
        )

        if not updated:
            raise HTTPException(
                status_code=404,
                detail="User account not found.",
            )

        updated_user = get_user_by_id(current_user["user_id"])

        return {
            "message": "Profile updated successfully.",
            "user": updated_user,
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("Profile update failed.")

        raise HTTPException(
            status_code=500,
            detail="Unable to update your profile. Please try again.",
        )


# --------------------------------------------------
# Change Password
# --------------------------------------------------

@app.put("/auth/change-password")
def change_password(
    request: ChangePasswordRequest,
    current_user: dict = Depends(get_current_user),
):
    if request.current_password == request.new_password:
        raise HTTPException(
            status_code=400,
            detail="New password must be different from your current password.",
        )

    try:
        # Retrieve the password hash for the authenticated user.
        user_with_password = get_user_by_email(
            current_user["email"]
        )

        if not user_with_password:
            raise HTTPException(
                status_code=404,
                detail="User account not found.",
            )

        # Verify the current password.
        if not password_hash.verify(
            request.current_password,
            user_with_password["password_hash"],
        ):
            raise HTTPException(
                status_code=400,
                detail="Your current password is incorrect.",
            )

        # Hash the new password before saving it.
        new_password_hash = password_hash.hash(
            request.new_password
        )

        updated = update_user_password(
            user_id=current_user["user_id"],
            password_hash=new_password_hash,
        )

        if not updated:
            raise HTTPException(
                status_code=404,
                detail="User account not found.",
            )

        return {
            "message": "Password changed successfully."
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception(
            "Password change failed for user_id=%s",
            current_user["user_id"],
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to change your password. Please try again.",
        )


# --------------------------------------------------
# Upload PDF
# --------------------------------------------------


@app.post("/upload")
async def upload_pdf(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
):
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

    stored_filename = f"{document_id}_{safe_filename}"
    file_path = UPLOAD_DIR / stored_filename

    user_id = str(current_user["user_id"])
    cloud_storage = is_cloud_storage_enabled()
    storage_path = build_storage_path(
        user_id,
        document_id,
        safe_filename,
    )

    total_bytes = 0
    vectors_stored = False
    storage_uploaded = False
    file_hasher = hashlib.sha256()

    try:
        async with aiofiles.open(file_path, "wb") as buffer:
            while content := await file.read(UPLOAD_CHUNK_SIZE):
                total_bytes += len(content)

                if total_bytes > MAX_FILE_SIZE:
                    raise HTTPException(
                        status_code=413,
                        detail="PDF exceeds the 20 MB upload limit.",
                    )

                file_hasher.update(content)
                await buffer.write(content)

        if total_bytes == 0:
            raise HTTPException(
                status_code=400,
                detail="The uploaded file is empty.",
            )

        with open(file_path, "rb") as uploaded_file:
            header = uploaded_file.read(1024)

        if b"%PDF-" not in header:
            raise HTTPException(
                status_code=400,
                detail="The uploaded file is not a valid PDF.",
            )

        content_hash = file_hasher.hexdigest()

        existing_document = get_document_by_hash(
            content_hash,
            user_id,
        )

        if existing_document:
            raise HTTPException(
                status_code=409,
                detail=(
                    "This document has already been uploaded as "
                    f"'{existing_document['filename']}'."
                ),
            )

        # Store original PDF in Supabase when cloud storage is enabled.
        if cloud_storage:
            upload_pdf_to_storage(file_path, storage_path)
            storage_uploaded = True

        pages = extract_pdf_text(str(file_path))

        chunks = chunk_pages(
            pages=pages,
            document_id=document_id,
            source_filename=safe_filename,
        )

        if not chunks:
            raise ValueError(
                "No searchable text could be extracted from this PDF."
            )

        texts = [chunk["text"] for chunk in chunks]

        dense_embeddings = embed_documents(texts)
        sparse_embeddings = embed_sparse_documents(texts)

        stored_chunks = store_chunks(
            chunks,
            dense_embeddings,
            sparse_embeddings,
        )
        vectors_stored = True

        save_document(
            document_id=document_id,
            filename=safe_filename,
            total_pages=len(pages),
            total_chunks=len(chunks),
            content_hash=content_hash,
            user_id=user_id,
        )

        # Cloud copies are permanent; local copy was only for processing.
        if cloud_storage:
            file_path.unlink(missing_ok=True)

        logger.info(
            "Document uploaded: document_id=%s user_id=%s",
            document_id,
            user_id,
        )

        send_notification_safely(
            user_id=user_id,
            title="Document uploaded",
            message=(
                f"'{safe_filename}' was successfully uploaded and processed."
            ),
            notification_type="success",
        )

        return {
            "document_id": document_id,
            "filename": safe_filename,
            "total_pages": len(pages),
            "total_chunks": len(chunks),
            "stored_chunks": stored_chunks,
            "message": "PDF processed successfully.",
        }

    except HTTPException:
        cleanup_failed_upload(
            file_path,
            document_id,
            vectors_stored,
        )
        if storage_uploaded:
            try:
                delete_pdf_from_storage(storage_path)
            except Exception:
                logger.exception("Failed to clean up uploaded PDF in Storage.")
        raise

    except DuplicateDocumentError as exc:
        cleanup_failed_upload(file_path, document_id, vectors_stored)
        if storage_uploaded:
            try:
                delete_pdf_from_storage(storage_path)
            except Exception:
                logger.exception("Failed to clean up uploaded PDF in Storage.")

        raise HTTPException(status_code=409, detail=str(exc)) from exc

    except ValueError as exc:
        cleanup_failed_upload(file_path, document_id, vectors_stored)
        if storage_uploaded:
            try:
                delete_pdf_from_storage(storage_path)
            except Exception:
                logger.exception("Failed to clean up uploaded PDF in Storage.")

        raise HTTPException(status_code=400, detail=str(exc)) from exc

    except Exception:
        cleanup_failed_upload(file_path, document_id, vectors_stored)
        if storage_uploaded:
            try:
                delete_pdf_from_storage(storage_path)
            except Exception:
                logger.exception("Failed to clean up uploaded PDF in Storage.")

        logger.exception("PDF upload failed for document_id=%s", document_id)
        raise HTTPException(
            status_code=500,
            detail="An error occurred while processing the PDF.",
        )

    finally:
        await file.close()


# --------------------------------------------------
# Document Library
# --------------------------------------------------

@app.get("/documents")
def list_documents(
    search: str | None = Query(
        default=None,
        max_length=200,
    ),
    current_user: dict = Depends(get_current_user),
):
    try:
        search = search.strip() if search else None
        search = search or None

        documents = get_all_documents(
            user_id=current_user["user_id"],
            search=search,
        )

        return {
            "total_documents": len(documents),
            "documents": documents,
        }

    except Exception:
        logger.exception(
            "Failed to retrieve document library for user_id=%s",
            current_user["user_id"],
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve documents. Please try again.",
        )


# --------------------------------------------------
# Delete Document
# --------------------------------------------------

@app.delete("/documents/{document_id}")
def delete_document(
    document_id: str,
    current_user: dict = Depends(get_current_user),
):
    """
    Delete a document only if it belongs to the authenticated user.

    Cleanup order:
    1. Qdrant
    2. Local PDF
    3. SQLite metadata
    """

    document_id = validate_document_id(document_id)

    document = get_document(
        document_id,
        current_user["user_id"],
    )

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found.",
        )

    
    try:
        user_id = str(current_user["user_id"])

        # Delete the cloud PDF first, if cloud storage is enabled.
        if is_cloud_storage_enabled():
            storage_path = build_storage_path(
                user_id,
                document_id,
                document["filename"],
            )
            delete_pdf_from_storage(storage_path)

        # Delete vector chunks.
        delete_document_chunks(document_id)

        # Clean up any local copies.
        matching_files = list(
            UPLOAD_DIR.glob(f"{document_id}_*.pdf")
        )

        for matching_file in matching_files:
            file_path = matching_file.resolve()

            if (
                file_path.parent != UPLOAD_DIR.resolve()
                or not file_path.is_file()
            ):
                raise RuntimeError(
                    "An invalid document file path was encountered."
                )

            file_path.unlink()

        # Delete database metadata last.
        deleted = delete_document_metadata(
            document_id,
            user_id,
        )

        if not deleted:
            raise RuntimeError(
                "Document metadata could not be deleted."
            )

        logger.info(
            "Document deleted: document_id=%s user_id=%s",
            document_id,
            user_id,
        )

        send_notification_safely(
            user_id=user_id,
            title="Document deleted",
            message=f"'{document['filename']}' was successfully deleted.",
            notification_type="success",
        )

        return {
            "message": "Document deleted successfully.",
        }

    except Exception:
        logger.exception(
            "Document deletion failed: document_id=%s",
            document_id,
        )
        raise HTTPException(
            status_code=500,
            detail="Could not completely delete the document.",
        )



# --------------------------------------------------
# Serve Original PDF
# --------------------------------------------------


@app.get("/documents/{document_id}/file")
def get_document_file(
    document_id: str,
    current_user: dict = Depends(get_current_user),
):
    document_id = validate_document_id(document_id)

    user_id = str(current_user["user_id"])
    document = get_document(document_id, user_id)

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found.",
        )

    if is_cloud_storage_enabled():
        storage_path = build_storage_path(
            user_id,
            document_id,
            document["filename"],
        )

        try:
            pdf_bytes = download_pdf_from_storage(storage_path)
        except Exception:
            logger.exception(
                "Could not retrieve PDF from Supabase: %s",
                document_id,
            )
            raise HTTPException(
                status_code=404,
                detail="Original PDF file could not be found.",
            )

        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": (
                    f'inline; filename="{document["filename"]}"'
                )
            },
        )

    matching_files = list(
        UPLOAD_DIR.glob(f"{document_id}_*.pdf")
    )

    if len(matching_files) != 1:
        raise HTTPException(
            status_code=404,
            detail="Original PDF file could not be found.",
        )

    file_path = matching_files[0].resolve()

    if (
        file_path.parent != UPLOAD_DIR.resolve()
        or not file_path.is_file()
    ):
        raise HTTPException(
            status_code=404,
            detail="Original PDF file could not be found.",
        )

    return FileResponse(
        path=file_path,
        media_type="application/pdf",
        filename=document["filename"],
        content_disposition_type="inline",
    )


# --------------------------------------------------
# Locate Citation Evidence
# --------------------------------------------------

@app.post("/documents/{document_id}/evidence-location")
def locate_evidence(
    document_id: str,
    request: EvidenceLocationRequest,
    current_user: dict = Depends(get_current_user),
):
    """
    Locate evidence passages only in a document owned by the user.
    """

    document_id = validate_document_id(document_id)

    document = get_document(
        document_id,
        current_user["user_id"],
    )

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found.",
        )

    if request.page < 1:
        raise HTTPException(
            status_code=400,
            detail="Page number must be greater than zero.",
        )

    if request.page > document["total_pages"]:
        raise HTTPException(
            status_code=400,
            detail="Page number exceeds the document's total pages.",
        )

    if not request.evidence_passages:
        raise HTTPException(
            status_code=400,
            detail="At least one evidence passage is required.",
        )

    if len(request.evidence_passages) > MAX_EVIDENCE_PASSAGES:
        raise HTTPException(
            status_code=400,
            detail=(
                f"A maximum of {MAX_EVIDENCE_PASSAGES} "
                "evidence passages is allowed."
            ),
        )

    if any(
        not isinstance(passage, str) or not passage.strip()
        for passage in request.evidence_passages
    ):
        raise HTTPException(
            status_code=400,
            detail="Evidence passages cannot be empty.",
        )

    if any(
        len(passage) > MAX_EVIDENCE_PASSAGE_LENGTH
        for passage in request.evidence_passages
    ):
        raise HTTPException(
            status_code=400,
            detail=(
                "Each evidence passage must not exceed "
                f"{MAX_EVIDENCE_PASSAGE_LENGTH} characters."
            ),
        )

    
    if is_cloud_storage_enabled():
        storage_path = build_storage_path(
            str(current_user["user_id"]),
            document_id,
            document["filename"],
        )

        try:
            pdf_bytes = download_pdf_from_storage(storage_path)

            with tempfile.NamedTemporaryFile(
                suffix=".pdf",
                delete=False,
                dir=UPLOAD_DIR,
            ) as temp_file:
                temp_file.write(pdf_bytes)
                file_path = Path(temp_file.name)

            try:
                boxes = find_multiple_evidence_boxes(
                    pdf_path=str(file_path),
                    page_number=request.page,
                    evidence_passages=request.evidence_passages,
                )
            finally:
                file_path.unlink(missing_ok=True)

        except HTTPException:
            raise
        except Exception:
            logger.exception(
                "Evidence lookup failed for document_id=%s",
                document_id,
            )
            raise HTTPException(
                status_code=500,
                detail="Could not locate evidence in the original PDF.",
            )

    else:
        matching_files = list(
            UPLOAD_DIR.glob(f"{document_id}_*.pdf")
        )

        if len(matching_files) != 1:
            raise HTTPException(
                status_code=404,
                detail="Original PDF file could not be found.",
            )

        file_path = matching_files[0].resolve()

        if (
            file_path.parent != UPLOAD_DIR.resolve()
            or not file_path.is_file()
        ):
            raise HTTPException(
                status_code=404,
                detail="Original PDF file could not be found.",
            )

        boxes = find_multiple_evidence_boxes(
            pdf_path=str(file_path),
            page_number=request.page,
            evidence_passages=request.evidence_passages,
        )

    return {
        "document_id": document_id,
        "page": request.page,
        "found": bool(boxes),
        "boxes": boxes,
    }



# --------------------------------------------------
# Ask Question
# --------------------------------------------------

@app.post("/ask")
def ask_question(
    request: AskRequest,
    current_user: dict = Depends(get_current_user),
):
    """
    Answer questions only about a document owned by the user.
    """

    document_id = validate_document_id(request.document_id)

    # Check ownership before querying Qdrant.
    document = get_document(
        document_id,
        current_user["user_id"],
    )

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found.",
        )

    question = request.question.strip()

    if not question:
        raise HTTPException(
            status_code=400,
            detail="Question cannot be empty.",
        )

    try:
        retrieved_chunks = search_document(
            question=question,
            document_id=document_id,
            limit=5,
        )

        result = generate_structured_answer(
            question=question,
            retrieved_chunks=retrieved_chunks,
        )

        return {
            "document_id": document_id,
            "question": question,
            "answer": result["answer"],
            "citations": result["citations"],
        }

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        ) from exc

    except Exception:
        logger.exception(
            "Question answering failed: document_id=%s",
            document_id,
        )

        raise HTTPException(
            status_code=500,
            detail="Failed to generate an answer. Please try again.",
        )


# --------------------------------------------------
# Notifications
# --------------------------------------------------

@app.get("/notifications")
async def get_notifications(
    current_user: dict = Depends(get_current_user),
):
    user_id = current_user["user_id"]

    notifications = get_user_notifications(user_id)

    unread_count = sum(
        1 for notification in notifications
        if not notification["is_read"]
    )

    return {
        "notifications": notifications,
        "unread_count": unread_count,
    }


@app.patch("/notifications/{notification_id}/read")
async def read_notification(
    notification_id: str,
    current_user: dict = Depends(get_current_user),
):
    user_id = current_user["user_id"]

    updated = mark_notification_read(notification_id, user_id)

    if not updated:
        raise HTTPException(
            status_code=404,
            detail="Notification not found.",
        )

    return {"message": "Notification marked as read."}


@app.patch("/notifications/read-all")
async def read_all_notifications(
    current_user: dict = Depends(get_current_user),
):
    user_id = current_user["user_id"]

    updated_count = mark_all_notifications_read(user_id)

    return {
        "message": "All notifications marked as read.",
        "updated_count": updated_count,
    }


@app.delete("/notifications/{notification_id}")
async def remove_notification(
    notification_id: str,
    current_user: dict = Depends(get_current_user),
):
    user_id = current_user["user_id"]

    deleted = delete_notification(notification_id, user_id)

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Notification not found.",
        )

    return {"message": "Notification deleted successfully."}
