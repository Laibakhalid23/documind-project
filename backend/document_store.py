import os
import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path


# --------------------------------------------------
# Database Configuration
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent
DATABASE_PATH = Path(
    os.getenv("DOCUMIND_DB_PATH", str(BASE_DIR / "documind.db"))
)

DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)


class DuplicateDocumentError(Exception):
    """Raised when a user uploads identical document content twice."""


class DuplicateUserError(Exception):
    """Raised when a user tries to register with an existing email."""


# --------------------------------------------------
# Database Connection
# --------------------------------------------------

def get_connection():
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    return connection


# --------------------------------------------------
# Initialize Database Tables and Migrations
# --------------------------------------------------

def initialize_document_store():
    """
    Initialize users and documents tables.

    Safely migrates existing databases:
    - Adds user_id to older documents tables.
    - Preserves existing document records.
    - Removes the previous global content-hash uniqueness rule.
    - Creates user-specific document duplicate protection.

    Existing documents retain user_id = NULL until explicitly assigned.
    """

    with get_connection() as connection:

        # ------------------------------------------
        # Users Table
        # ------------------------------------------

        connection.execute("""
            CREATE TABLE IF NOT EXISTS users (
                user_id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT NOT NULL COLLATE NOCASE UNIQUE,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)

        # ------------------------------------------
        # Documents Table
        # ------------------------------------------

        connection.execute("""
            CREATE TABLE IF NOT EXISTS documents (
                document_id TEXT PRIMARY KEY,
                filename TEXT NOT NULL,
                total_pages INTEGER NOT NULL,
                total_chunks INTEGER NOT NULL,
                uploaded_at TEXT NOT NULL
            )
        """)

        columns = {
            row["name"]
            for row in connection.execute(
                "PRAGMA table_info(documents)"
            ).fetchall()
        }

        if "content_hash" not in columns:
            connection.execute("""
                ALTER TABLE documents
                ADD COLUMN content_hash TEXT
            """)

        if "user_id" not in columns:
            connection.execute("""
                ALTER TABLE documents
                ADD COLUMN user_id TEXT REFERENCES users(user_id)
            """)

        # ------------------------------------------
        # Migrate Previous Duplicate Detection
        # ------------------------------------------

        # The old index enforced global uniqueness.
        # We now enforce uniqueness separately for each user.
        connection.execute("""
            DROP INDEX IF EXISTS idx_documents_content_hash
        """)

        connection.execute("""
            CREATE UNIQUE INDEX IF NOT EXISTS
            idx_documents_user_content_hash
            ON documents(user_id, content_hash)
            WHERE content_hash IS NOT NULL
              AND user_id IS NOT NULL
        """)

        # Useful index for retrieving each user's documents.
        connection.execute("""
            CREATE INDEX IF NOT EXISTS
            idx_documents_user_id
            ON documents(user_id)
        """)


        # ------------------------------------------
        # Notifications Table
        # ------------------------------------------

        connection.execute("""
            CREATE TABLE IF NOT EXISTS notifications (
                notification_id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL REFERENCES users(user_id)
                    ON DELETE CASCADE,
                title TEXT NOT NULL,
                message TEXT NOT NULL,
                notification_type TEXT NOT NULL DEFAULT 'info',
                is_read INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            )
        """)

        connection.execute("""
            CREATE INDEX IF NOT EXISTS
            idx_notifications_user_created
            ON notifications(user_id, created_at DESC)
        """)


# --------------------------------------------------
# User Management
# --------------------------------------------------

def create_user(
    name: str,
    email: str,
    password_hash: str,
):
    """
    Create a new user.

    Passwords must be hashed before reaching this function.
    Returns the newly created user metadata.
    """

    user_id = str(uuid.uuid4())
    normalized_email = email.strip().lower()
    normalized_name = name.strip()
    created_at = datetime.now(timezone.utc).isoformat()

    try:
        with get_connection() as connection:

            connection.execute(
                """
                INSERT INTO users (
                    user_id,
                    name,
                    email,
                    password_hash,
                    created_at
                )
                VALUES (?, ?, ?, ?, ?)
                """,
                (
                    user_id,
                    normalized_name,
                    normalized_email,
                    password_hash,
                    created_at,
                ),
            )

    except sqlite3.IntegrityError as exc:
        existing_user = get_user_by_email(normalized_email)

        if existing_user:
            raise DuplicateUserError(
                "An account with this email already exists."
            ) from exc

        raise

    return get_user_by_id(user_id)


def get_user_by_email(email: str):
    """
    Find a user by email address.

    Email matching is case-insensitive.
    Includes password_hash for login verification.
    """

    normalized_email = email.strip().lower()

    with get_connection() as connection:

        row = connection.execute(
            """
            SELECT *
            FROM users
            WHERE email = ? COLLATE NOCASE
            """,
            (normalized_email,),
        ).fetchone()

        return dict(row) if row else None


def get_user_by_id(user_id: str):
    """
    Find a user by their unique ID.

    Does not return the password hash.
    """

    with get_connection() as connection:

        row = connection.execute(
            """
            SELECT
                user_id,
                name,
                email,
                created_at
            FROM users
            WHERE user_id = ?
            """,
            (user_id,),
        ).fetchone()

        return dict(row) if row else None


# --------------------------------------------------
# Find Document By Content Hash
# --------------------------------------------------

def get_document_by_hash(
    content_hash: str,
    user_id: str,
):
    """
    Find an existing document with identical content
    belonging to the specified user.
    """

    with get_connection() as connection:

        row = connection.execute(
            """
            SELECT *
            FROM documents
            WHERE content_hash = ?
              AND user_id = ?
            """,
            (content_hash, user_id),
        ).fetchone()

        return dict(row) if row else None


# --------------------------------------------------
# Save Document Metadata
# --------------------------------------------------

def save_document(
    document_id: str,
    filename: str,
    total_pages: int,
    total_chunks: int,
    content_hash: str,
    user_id: str,
):
    """
    Save metadata for a successfully processed document.

    Every newly uploaded document must belong to a user.
    """

    uploaded_at = datetime.now(timezone.utc).isoformat()

    try:
        with get_connection() as connection:

            connection.execute(
                """
                INSERT INTO documents (
                    document_id,
                    filename,
                    total_pages,
                    total_chunks,
                    uploaded_at,
                    content_hash,
                    user_id
                )
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    document_id,
                    filename,
                    total_pages,
                    total_chunks,
                    uploaded_at,
                    content_hash,
                    user_id,
                ),
            )

    except sqlite3.IntegrityError as exc:
        existing_document = get_document_by_hash(
            content_hash,
            user_id,
        )

        if existing_document:
            raise DuplicateDocumentError(
                "This document has already been uploaded."
            ) from exc

        raise


# --------------------------------------------------
# Retrieve Documents
# --------------------------------------------------

def get_all_documents(
    user_id: str,
    search: str | None = None,
):
    """
    Return only the specified user's documents, newest first.

    When search is provided, filter filenames in SQLite
    using a case-insensitive partial match.
    """

    with get_connection() as connection:

        query = """
            SELECT
                document_id,
                filename,
                total_pages,
                total_chunks,
                uploaded_at
            FROM documents
            WHERE user_id = ?
        """

        parameters = [user_id]

        if search:
            # Treat SQL LIKE wildcard characters as literal text.
            escaped_search = (
                search
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_")
            )

            query += """
                AND filename LIKE ? ESCAPE '\\'
                COLLATE NOCASE
            """

            parameters.append(f"%{escaped_search}%")

        query += " ORDER BY uploaded_at DESC"

        rows = connection.execute(
            query,
            tuple(parameters),
        ).fetchall()

        return [dict(row) for row in rows]


# --------------------------------------------------
# Retrieve One Document
# --------------------------------------------------

def get_document(
    document_id: str,
    user_id: str,
):
    """
    Return metadata only if the document belongs to the user.
    """

    with get_connection() as connection:

        row = connection.execute(
            """
            SELECT *
            FROM documents
            WHERE document_id = ?
              AND user_id = ?
            """,
            (document_id, user_id),
        ).fetchone()

        return dict(row) if row else None


# --------------------------------------------------
# Delete Document Metadata
# --------------------------------------------------

def delete_document_metadata(
    document_id: str,
    user_id: str,
):
    """
    Delete metadata only if the document belongs to the user.
    """

    with get_connection() as connection:

        cursor = connection.execute(
            """
            DELETE FROM documents
            WHERE document_id = ?
              AND user_id = ?
            """,
            (document_id, user_id),
        )

        return cursor.rowcount > 0


# --------------------------------------------------
# Update User Profile
# --------------------------------------------------

def update_user_name(user_id: str, name: str):
    """
    Update the authenticated user's display name.
    """

    normalized_name = name.strip()

    with get_connection() as connection:
        cursor = connection.execute(
            """
            UPDATE users
            SET name = ?
            WHERE user_id = ?
            """,
            (normalized_name, user_id),
        )

        return cursor.rowcount > 0


# --------------------------------------------------
# Update User Password
# --------------------------------------------------

def update_user_password(user_id: str, password_hash: str):
    """
    Update the authenticated user's password hash.
    """

    with get_connection() as connection:
        cursor = connection.execute(
            """
            UPDATE users
            SET password_hash = ?
            WHERE user_id = ?
            """,
            (password_hash, user_id),
        )

        return cursor.rowcount > 0



# --------------------------------------------------
# Notifications
# --------------------------------------------------

def create_notification(
    user_id: str,
    title: str,
    message: str,
    notification_type: str = "info",
):
    """
    Create a notification for a specific user.
    """

    notification_id = str(uuid.uuid4())
    created_at = datetime.now(timezone.utc).isoformat()

    with get_connection() as connection:
        connection.execute(
            """
            INSERT INTO notifications (
                notification_id,
                user_id,
                title,
                message,
                notification_type,
                is_read,
                created_at
            )
            VALUES (?, ?, ?, ?, ?, 0, ?)
            """,
            (
                notification_id,
                user_id,
                title,
                message,
                notification_type,
                created_at,
            ),
        )

    return notification_id


def get_user_notifications(user_id: str):
    """
    Retrieve notifications belonging to one user.
    """

    with get_connection() as connection:
        rows = connection.execute(
            """
            SELECT *
            FROM notifications
            WHERE user_id = ?
            ORDER BY created_at DESC
            LIMIT 50
            """,
            (user_id,),
        ).fetchall()

        return [dict(row) for row in rows]


def mark_notification_read(
    notification_id: str,
    user_id: str,
):
    with get_connection() as connection:
        cursor = connection.execute(
            """
            UPDATE notifications
            SET is_read = 1
            WHERE notification_id = ?
              AND user_id = ?
            """,
            (notification_id, user_id),
        )

        return cursor.rowcount > 0


def mark_all_notifications_read(user_id: str):
    with get_connection() as connection:
        cursor = connection.execute(
            """
            UPDATE notifications
            SET is_read = 1
            WHERE user_id = ?
              AND is_read = 0
            """,
            (user_id,),
        )

        return cursor.rowcount


def delete_notification(
    notification_id: str,
    user_id: str,
):
    with get_connection() as connection:
        cursor = connection.execute(
            """
            DELETE FROM notifications
            WHERE notification_id = ?
              AND user_id = ?
            """,
            (notification_id, user_id),
        )

        return cursor.rowcount > 0
