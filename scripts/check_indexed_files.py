import os
from langchain_community.vectorstores import Chroma
from langchain_huggingface import HuggingFaceEmbeddings

# Configuration
DB_DIR = "/Users/dmitry_user/@-Work/Blacktyres/llm_agent/Knowledge-Base-BT/vector_db/chroma"
COLLECTION_NAME = "kb_blacktyres"
EMBEDDING_MODEL = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"

print("Initializing embeddings...")
embeddings = HuggingFaceEmbeddings(model_name=EMBEDDING_MODEL)
print(f"Connecting to Chroma at {DB_DIR}...")
vectorstore = Chroma(
    persist_directory=DB_DIR,
    embedding_function=embeddings,
    collection_name=COLLECTION_NAME
)

# Get all metadata
data = vectorstore.get()
metadatas = data.get('metadatas', [])
filenames = set([m.get('filename') for m in metadatas if m and m.get('filename')])

print(f"\n--- Indexed Files ({len(filenames)}) ---")
for f in sorted(list(filenames)):
    print(f"- {f}")
