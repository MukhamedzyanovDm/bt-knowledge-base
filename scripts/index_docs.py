#!/usr/bin/env python3
import os
import sys
from langchain_community.vectorstores import Chroma
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_text_splitters import MarkdownHeaderTextSplitter, RecursiveCharacterTextSplitter
from langchain_core.documents import Document

# Configuration
DB_DIR = "/Users/dmitry_user/@-Work/Blacktyres/llm_agent/Knowledge-Base-BT/vector_db/chroma"
DOCS_DIR = "/Users/dmitry_user/@-Work/Blacktyres/llm_agent/Knowledge-Base-BT/docs/processed"
COLLECTION_NAME = "kb_blacktyres"
EMBEDDING_MODEL = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"

def index_documents():
    print("--- Starting Documentation Indexing ---")
    
    # 1. Initialize Embeddings
    print(f"Initializing embeddings ({EMBEDDING_MODEL})...")
    embeddings = HuggingFaceEmbeddings(model_name=EMBEDDING_MODEL)
    
    # 2. Get list of MD files
    if not os.path.exists(DOCS_DIR):
        print(f"Error: Directory {DOCS_DIR} not found.")
        return
        
    md_files = [f for f in os.listdir(DOCS_DIR) if f.endswith(".md")]
    if not md_files:
        print(f"No Markdown files found in {DOCS_DIR}")
        return
    
    print(f"Found {len(md_files)} files to index.")

    all_chunks = []
    
    # Define headers to split on
    headers_to_split_on = [
        ("#", "Header 1"),
        ("##", "Header 2"),
        ("###", "Header 3"),
    ]
    
    markdown_splitter = MarkdownHeaderTextSplitter(headers_to_split_on=headers_to_split_on)
    text_splitter = RecursiveCharacterTextSplitter(chunk_size=1500, chunk_overlap=150)

    for filename in md_files:
        print(f"Processing: {filename}...")
        file_path = os.path.join(DOCS_DIR, filename)
        
        try:
            with open(file_path, "r", encoding="utf-8") as f:
                content = f.read()
            
            # Split by headers first to preserve structure
            segments = markdown_splitter.split_text(content)
            
            # Then split large segments into smaller chunks
            file_chunks = text_splitter.split_documents(segments)
            
            # Add metadata for search and filtering
            for i, chunk in enumerate(file_chunks):
                chunk.metadata["filename"] = filename
                chunk.metadata["chunk_index"] = i
                all_chunks.append(chunk)
                
        except Exception as e:
            print(f"  [ERROR] Failed to process {filename}: {e}")

    if not all_chunks:
        print("No content to index.")
        return

    # 3. Create/Update Vector Store
    print(f"Updating vector store at {DB_DIR}...")
    
    try:
        vectorstore = Chroma.from_documents(
            documents=all_chunks,
            embedding=embeddings,
            persist_directory=DB_DIR,
            collection_name=COLLECTION_NAME
        )
        print(f"Successfully indexed {len(all_chunks)} chunks from {len(md_files)} files.")
        print(f"Collection: {COLLECTION_NAME}")
    except Exception as e:
        print(f"  [CRITICAL] Indexing failed: {e}")

if __name__ == "__main__":
    index_documents()
