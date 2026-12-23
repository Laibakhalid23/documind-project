
from fastembed import TextEmbedding, SparseTextEmbedding


DENSE_MODEL = "BAAI/bge-small-en-v1.5"
SPARSE_MODEL = "Qdrant/bm25"


# Initialize dense embedding model
dense_model = TextEmbedding(
    model_name=DENSE_MODEL
)


# Initialize sparse embedding model
sparse_model = SparseTextEmbedding(
    model_name=SPARSE_MODEL
)


def embed_documents(texts: list[str]):
    """
    Generate dense embeddings for document chunks.
    """

    embeddings = dense_model.embed(texts)

    return list(embeddings)


def embed_query(query: str):
    """
    Generate a dense embedding for a user query.
    """

    embedding = dense_model.query_embed(query)

    return list(embedding)[0]


def embed_sparse_documents(texts: list[str]):
    """
    Generate sparse BM25 embeddings for document chunks.
    """

    embeddings = sparse_model.embed(texts)

    return list(embeddings)


def embed_sparse_query(query: str):
    """
    Generate a sparse BM25 embedding for a user query.
    """

    embedding = sparse_model.query_embed(query)

    return list(embedding)[0]
