import os
import argparse
from langchain_community.vectorstores import Chroma
from langchain_huggingface import HuggingFaceEmbeddings

# Configuration
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_DIR = os.path.join(BASE_DIR, "vector_db", "chroma")
COLLECTION_NAME = "kb_blacktyres"
EMBEDDING_MODEL = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"

def main():
    parser = argparse.ArgumentParser(description="Inspect ChromaDB contents")
    parser.add_argument("--filename", type=str, help="Filter by filename")
    parser.add_argument("--chunk", type=int, help="Filter by chunk_index")
    parser.add_argument("--limit", type=int, default=10, help="Limit number of chunks to show")
    args = parser.parse_args()

    # Silencing some warnings
    os.environ['TOKENIZERS_PARALLELISM'] = 'false'

    embeddings = HuggingFaceEmbeddings(model_name=EMBEDDING_MODEL)
    vectorstore = Chroma(
        persist_directory=DB_DIR,
        embedding_function=embeddings,
        collection_name=COLLECTION_NAME
    )

    where_clause = None
    conditions = []
    if args.filename:
        conditions.append({"filename": {"$eq": args.filename}})
    if args.chunk is not None:
        conditions.append({"chunk_index": {"$eq": args.chunk}})

    if len(conditions) == 1:
        where_clause = conditions[0]
    elif len(conditions) > 1:
        where_clause = {"$and": conditions}

    data = vectorstore.get(where=where_clause)
    
    total = len(data['ids'])
    print(f"Chunks matching criteria: {total}")

    for i in range(min(total, args.limit)):
        metadata = data['metadatas'][i]
        content = data['documents'][i]
        
        print(f"\n[Chunk] Index: {metadata.get('chunk_index')} | ID: {data['ids'][i]}")
        print(f"Metadata: {metadata}")
        print("-" * 40)
        print(content)
        print("-" * 40)

if __name__ == "__main__":
    main()
