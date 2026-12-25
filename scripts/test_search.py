import os
from langchain_community.vectorstores import Chroma
from langchain_huggingface import HuggingFaceEmbeddings

DB_DIR = "vector_db/chroma"
COLLECTION_NAME = "kb_blacktyres"
EMBEDDING_MODEL = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"

embeddings = HuggingFaceEmbeddings(model_name=EMBEDDING_MODEL)
vectorstore = Chroma(
    persist_directory=DB_DIR,
    embedding_function=embeddings,
    collection_name=COLLECTION_NAME
)

query = "Как внести изменения в РокетДата?"
print("\n--- ТЕСТ ПОИСКА ---")
docs_and_scores = vectorstore.similarity_search_with_score(query, k=5)

for i, (doc, score) in enumerate(docs_and_scores):
    print(f"\n[Результат {i+1}] (Score: {score:.4f})")
    print(f"Источник: {doc.metadata.get('filename')}")
    print(f"Контент:\n{doc.page_content[:500]}...")
