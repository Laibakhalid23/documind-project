from fastembed import TextEmbedding


DENSE_MODEL = "BAAI/bge-small-en-v1.5"


embedding_model = TextEmbedding(
    model_name=DENSE_MODEL
)


def embed_documents(texts: list[str]):
    """
    Generate dense embeddings for document chunks.
    """

    embeddings = embedding_model.embed(texts)

    return list(embeddings)


def embed_query(query: str):
    """
    Generate a dense embedding for a user query.
    """

    embedding = embedding_model.query_embed(query)

    return list(embedding)[0]