import os
from langchain_community.vectorstores import Chroma
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_text_splitters import MarkdownHeaderTextSplitter, RecursiveCharacterTextSplitter

# Configuration
DB_DIR = "/Users/dmitry_user/@-Work/Blacktyres/llm_agent/Knowledge-Base-BT/vector_db/chroma"
DOCS_DIR = "/Users/dmitry_user/@-Work/Blacktyres/llm_agent/Knowledge-Base-BT/docs/processed"
COLLECTION_NAME = "kb_blacktyres"
EMBEDDING_MODEL = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"

def reindex():
    print("--- Re-indexing Documentation ---")
    embeddings = HuggingFaceEmbeddings(model_name=EMBEDDING_MODEL)
    
    # 1. Clear old collection
    print(f"Deleting old collection {COLLECTION_NAME}...")
    vectorstore = Chroma(
        persist_directory=DB_DIR,
        embedding_function=embeddings,
        collection_name=COLLECTION_NAME
    )
    vectorstore.delete_collection()
    
    # 2. Index new files
    md_files = [f for f in os.listdir(DOCS_DIR) if f.endswith(".md")]
    print(f"Found {len(md_files)} files to index.")

    headers_to_split_on = [
        ("#", "Header 1"),
        ("##", "Header 2"),
        ("###", "Header 3"),
    ]
    markdown_splitter = MarkdownHeaderTextSplitter(headers_to_split_on=headers_to_split_on)
    text_splitter = RecursiveCharacterTextSplitter(chunk_size=1500, chunk_overlap=150)

    all_chunks = []
    for filename in md_files:
        print(f"Processing: {filename}...")
        file_path = os.path.join(DOCS_DIR, filename)
        with open(file_path, "r", encoding="utf-8") as f:
            content = f.read()
        
        segments = markdown_splitter.split_text(content)
        file_chunks = text_splitter.split_documents(segments)
        
        for i, chunk in enumerate(file_chunks):
            chunk.metadata["filename"] = filename
            chunk.metadata["chunk_index"] = i
            all_chunks.append(chunk)
            
    if all_chunks:
        Chroma.from_documents(
            documents=all_chunks,
            embedding=embeddings,
            persist_directory=DB_DIR,
            collection_name=COLLECTION_NAME
        )
        print(f"Successfully re-indexed {len(all_chunks)} chunks.")

if __name__ == "__main__":
    reindex()
