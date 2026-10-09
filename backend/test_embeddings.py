from embedding_service import embed_documents, embed_query


# Test document embedding
texts = [
    "The library allows students to borrow books.",
    "Students can return borrowed books before the due date."
]

document_embeddings = embed_documents(texts)

print("Number of document embeddings:", len(document_embeddings))
print("Vector dimension:", len(document_embeddings[0]))
print("First 5 values:", document_embeddings[0][:5])


# Test query embedding
query = "How can students borrow books?"

query_embedding = embed_query(query)

print("\nQuery vector dimension:", len(query_embedding))
print("First 5 query values:", query_embedding[:5])