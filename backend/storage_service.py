
import logging
import os

from supabase import create_client

logger = logging.getLogger(__name__)

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SECRET_KEY = os.getenv("SUPABASE_SECRET_KEY")
SUPABASE_BUCKET = os.getenv(
    "SUPABASE_BUCKET",
    "documind-documents",
)

storage_client = None

if SUPABASE_URL and SUPABASE_SECRET_KEY:
    storage_client = create_client(
        SUPABASE_URL,
        SUPABASE_SECRET_KEY,
    )


def is_cloud_storage_enabled():
    return storage_client is not None


def build_storage_path(user_id, document_id, filename):
    return f"{user_id}/{document_id}_{filename}"


def upload_pdf(file_path, storage_path):
    if not storage_client:
        raise RuntimeError("Supabase Storage is not configured.")

    with open(file_path, "rb") as file:
        return storage_client.storage.from_(
            SUPABASE_BUCKET
        ).upload(
            path=storage_path,
            file=file,
            file_options={
                "content-type": "application/pdf",
                "upsert": "false",
            },
        )


def download_pdf(storage_path):
    if not storage_client:
        raise RuntimeError("Supabase Storage is not configured.")

    return storage_client.storage.from_(
        SUPABASE_BUCKET
    ).download(storage_path)


def delete_pdf(storage_path):
    if not storage_client:
        raise RuntimeError("Supabase Storage is not configured.")

    return storage_client.storage.from_(
        SUPABASE_BUCKET
    ).remove([storage_path])
