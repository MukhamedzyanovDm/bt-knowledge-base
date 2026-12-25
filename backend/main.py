import os
import shutil
import re
from typing import List, Optional
from datetime import datetime
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from langchain_community.vectorstores import Chroma
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_ollama import ChatOllama
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.documents import Document
from langchain_text_splitters import MarkdownHeaderTextSplitter, RecursiveCharacterTextSplitter
import mammoth
from dotenv import load_dotenv

# Configuration
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PARENT_DIR = os.path.dirname(BASE_DIR)

# Локальные переменные окружения из backend/.env (ключи API и т.п.)
load_dotenv(os.path.join(BASE_DIR, ".env"))

DB_DIR = os.path.join(PARENT_DIR, "vector_db", "chroma")
COLLECTION_NAME = "kb_blacktyres"
EMBEDDING_MODEL = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"

# ── LLM-провайдер ─────────────────────────────────────────────
# LLM_PROVIDER: "deepseek" (DeepSeek Flash через API) или "ollama" (локальная модель).
# Если переменная не задана: deepseek при наличии DEEPSEEK_API_KEY, иначе ollama.
DEEPSEEK_API_KEY = os.getenv("DEEPSEEK_API_KEY", "").strip()
DEEPSEEK_BASE_URL = os.getenv("DEEPSEEK_BASE_URL", "https://api.deepseek.com").rstrip("/")
OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434").rstrip("/")

LLM_PROVIDER = os.getenv("LLM_PROVIDER", "").strip().lower()
if not LLM_PROVIDER:
    LLM_PROVIDER = "deepseek" if DEEPSEEK_API_KEY else "ollama"
if LLM_PROVIDER not in ("deepseek", "ollama"):
    LLM_PROVIDER = "ollama"

LLM_MODEL = os.getenv("LLM_MODEL", "").strip() or ("deepseek-flash" if LLM_PROVIDER == "deepseek" else "llama3.1:8b")


def create_llm(temperature: float = 0):
    """Возвращает клиент LLM выбранного провайдера (DeepSeek API или Ollama)."""
    if LLM_PROVIDER == "deepseek":
        from langchain_openai import ChatOpenAI
        if not DEEPSEEK_API_KEY:
            raise RuntimeError(
                "LLM_PROVIDER=deepseek, но DEEPSEEK_API_KEY не задан. "
                "Добавьте ключ в backend/.env или переменные окружения."
            )
        return ChatOpenAI(
            model=LLM_MODEL,
            api_key=DEEPSEEK_API_KEY,
            base_url=DEEPSEEK_BASE_URL,
            temperature=temperature,
        )
    return ChatOllama(model=LLM_MODEL, base_url=OLLAMA_BASE_URL, temperature=temperature)
PROCESSED_DOCS_DIR = os.path.join(PARENT_DIR, "docs", "processed")
RAW_DOCS_DIR = os.path.join(PARENT_DIR, "docs", "raw")
IMAGES_DIR = os.path.join(PARENT_DIR, "assets", "images")

app = FastAPI(title="BlackTyres Knowledge Base API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount the assets directory to serve images
app.mount("/assets", StaticFiles(directory=os.path.join(PARENT_DIR, "assets")), name="assets")

embeddings = HuggingFaceEmbeddings(model_name=EMBEDDING_MODEL)
llm = create_llm(0)

vectorstore = Chroma(
    persist_directory=DB_DIR,
    embedding_function=embeddings,
    collection_name=COLLECTION_NAME
)

class SearchResult(BaseModel):
    content: str
    metadata: dict
    score: float

class QueryRequest(BaseModel):
    query: str
    k: int = 10

class SummaryRequest(BaseModel):
    query: Optional[str] = None

class ArticleUpdate(BaseModel):
    content: str

class AskResponse(BaseModel):
    answer: str
    sources: List[str]

# Helper function for indexing a single file
def index_single_article(filename: str, content: str):
    headers_to_split_on = [
        ("#", "Header 1"),
        ("##", "Header 2"),
        ("###", "Header 3"),
    ]
    markdown_splitter = MarkdownHeaderTextSplitter(headers_to_split_on=headers_to_split_on)
    text_splitter = RecursiveCharacterTextSplitter(chunk_size=1500, chunk_overlap=150)
    
    segments = markdown_splitter.split_text(content)
    file_chunks = text_splitter.split_documents(segments)
    
    for i, chunk in enumerate(file_chunks):
        chunk.metadata["filename"] = filename
        chunk.metadata["chunk_index"] = i
        
    # Удаляем старые чанки этого файла перед добавлением новых
    try:
        vectorstore.delete(where={"filename": {"$eq": filename}})
    except Exception:
        pass # If file was not indexed before
        
    vectorstore.add_documents(file_chunks)
    print(f"Indexed {len(file_chunks)} chunks for {filename}")

@app.post("/upload-docx")
async def upload_docx(file: UploadFile = File(...), category: str = "INF"):
    if not file.filename.endswith(".docx"):
        raise HTTPException(status_code=400, detail="Only .docx files are supported")
    
    # Valid categories
    if category not in ["INF", "REG", "DOC", "PRK"]:
        category = "INF"
    
    # 1. Сохранение сырого файла
    os.makedirs(RAW_DOCS_DIR, exist_ok=True)
    raw_path = os.path.join(RAW_DOCS_DIR, file.filename)
    with open(raw_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # 2. Подготовка путей для конвертации
    file_base_name = file.filename.replace(".docx", "")
    # Санитизация имени для папки с картинками
    manual_type_safe = re.sub(r'[^\w\s-]', '', file_base_name).strip().lower().replace(" ", "_")
    
    output_filename = f"{category}_{manual_type_safe}.md"
    output_md_path = os.path.join(PROCESSED_DOCS_DIR, output_filename)
    image_dir = os.path.join(IMAGES_DIR, manual_type_safe)
    
    # 3. Конвертация (Логика из docx_to_md.py)
    try:
        os.makedirs(image_dir, exist_ok=True)
        image_counter = 0
        
        def convert_image(image):
            nonlocal image_counter
            image_counter += 1
            
            # Determine extension
            content_type = image.content_type
            extension = "png"
            if content_type == "image/jpeg": extension = "jpg"
            elif content_type == "image/png": extension = "png"
            elif content_type == "image/gif": extension = "gif"
            
            img_filename = f"{manual_type_safe}_{image_counter:03d}.{extension}"
            img_path = os.path.join(image_dir, img_filename)
            
            with image.open() as image_bytes:
                with open(img_path, "wb") as f:
                    f.write(image_bytes.read())
            return {"src": f"../../assets/images/{manual_type_safe}/{img_filename}"}

        with open(raw_path, "rb") as docx_file:
            result = mammoth.convert_to_markdown(
                docx_file, 
                convert_image=mammoth.images.img_element(convert_image)
            )
            markdown = result.value
            
            # Post-processing
            markdown = markdown.replace("\\.", ".").replace("\\(", "(").replace("\\)", ")")
            markdown = markdown.replace("\\_", "_").replace("\\-", "-").replace("\\+", "+").replace("\\!", "!")
            markdown = re.sub(r'!\[[a-zA-Z]:\\.*?\]', '![]', markdown)
            
            # Header fixes
            lines = markdown.split("\n")
            processed_lines = []
            for line in lines:
                clean_line = line.strip()
                header_match = re.search(r'<a id="(.*?)"></a>(.*)', clean_line)
                
                if header_match:
                    anchor_id = header_match.group(1)
                    title_text = header_match.group(2).strip()
                    
                    if not clean_line.startswith("#"):
                        title_text = re.sub(r'^\d+\.\s*', '', title_text)
                        if not title_text:
                            title_text = re.sub(r'([A-Z])', r' \1', anchor_id).strip()
                        processed_lines.append(f"<a id=\"{anchor_id}\"></a>\n## {title_text}")
                    else:
                        processed_lines.append(line)
                else:
                    processed_lines.append(line)
            
            final_markdown = "\n".join(processed_lines)
            
            os.makedirs(os.path.dirname(output_md_path), exist_ok=True)
            with open(output_md_path, "w", encoding="utf-8") as md_file:
                md_file.write(final_markdown)
        
        # 4. Индексация
        index_single_article(output_filename, final_markdown)
        
        return {
            "status": "success", 
            "filename": output_filename, 
            "images_extracted": image_counter
        }
        
    except Exception as e:
        print(f"Error processing upload: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/articles/{filename}")
async def delete_article(filename: str):
    if ".." in filename or filename.startswith("/"):
        raise HTTPException(status_code=400, detail="Invalid filename")
    
    file_path = os.path.join(PROCESSED_DOCS_DIR, filename)
    
    try:
        # 1. Удаление файла
        if os.path.exists(file_path):
            os.remove(file_path)
        
        # 2. Удаление из векторной базы
        vectorstore.delete(where={"filename": {"$eq": filename}})
        
        print(f"Deleted article and vectors for: {filename}")
        return {"status": "success", "message": f"Article {filename} deleted"}
        
    except Exception as e:
        print(f"Error deleting article: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/health")
async def health_check():
    return {"status": "healthy", "version": "4.2.0", "vector_store": COLLECTION_NAME, "llm": LLM_MODEL, "provider": LLM_PROVIDER}

@app.get("/list-articles")
async def list_articles():
    try:
        if not os.path.exists(PROCESSED_DOCS_DIR):
            return []
        files = [f for f in os.listdir(PROCESSED_DOCS_DIR) if f.endswith(".md")]
        articles = []
        for f in files:
            file_path = os.path.join(PROCESSED_DOCS_DIR, f)
            
            # Определение категории по префиксу
            if f.startswith("INF_"):
                category = "Инструкции"
                display_name = f[4:] 
            elif f.startswith("REG_"):
                category = "Регламенты"
                display_name = f[4:]
            elif f.startswith("DOC_"):
                category = "Документы"
                display_name = f[4:]
            else:
                category = "Инструкции"
                display_name = f

            title = display_name.replace(".md", "").replace("_", " ").title()
            
            try:
                with open(file_path, "r", encoding="utf-8") as file:
                    first_line = file.readline().strip()
                    if first_line:
                        title = first_line.lstrip('# ').replace('\\.', '.')
            except Exception:
                pass

            try:
                updated = datetime.fromtimestamp(os.path.getmtime(file_path)).strftime("%d.%m.%Y")
            except Exception:
                updated = ""

            articles.append({
                "id": f,
                "title": title,
                "category": category,
                "lastUpdated": updated,
                "views": 0,
                "status": "published"
            })
        return articles
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/stats")
async def get_stats():
    """Сводка для дашборда: документы, индекс, последние изменения, статус Ollama."""
    import json as _json
    import urllib.request as _urlreq
    from collections import Counter

    try:
        prefix_categories = {
            "INF_": "Инструкции",
            "REG_": "Регламенты",
            "DOC_": "Документы",
            "PRK_": "Приказы",
        }

        # 1. Файлы в каталоге
        files = [f for f in os.listdir(PROCESSED_DOCS_DIR) if f.endswith(".md")] if os.path.exists(PROCESSED_DOCS_DIR) else []
        documents = []
        for fname in files:
            fpath = os.path.join(PROCESSED_DOCS_DIR, fname)
            category = prefix_categories.get(fname[:4], "Инструкции")
            title = fname.replace(".md", "").replace("_", " ").title()
            try:
                with open(fpath, "r", encoding="utf-8") as fh:
                    first_line = fh.readline().strip()
                    if first_line:
                        title = first_line.lstrip("# ").replace("\\.", ".")
            except Exception:
                pass
            try:
                mtime = os.path.getmtime(fpath)
                updated = datetime.fromtimestamp(mtime).strftime("%d.%m.%Y")
            except Exception:
                mtime = 0
                updated = ""
            documents.append({
                "id": fname,
                "title": title,
                "category": category,
                "updated": updated,
                "_mtime": mtime,
            })

        # 2. Векторный индекс
        data = vectorstore.get(include=["metadatas"])
        metadatas = data.get("metadatas") or []
        chunk_counts = Counter()
        for meta in metadatas:
            if meta and meta.get("filename"):
                chunk_counts[meta["filename"]] += 1
        total_chunks = sum(chunk_counts.values())

        current_file_set = set(files)
        indexed_current = {f for f in current_file_set if chunk_counts.get(f, 0) > 0}
        stale_files = {f: c for f, c in chunk_counts.items() if f not in current_file_set}
        stale_chunks = sum(stale_files.values())

        for doc in documents:
            doc["chunks"] = int(chunk_counts.get(doc["id"], 0))

        top_documents = sorted(
            [d for d in documents if d["chunks"] > 0],
            key=lambda d: d["chunks"],
            reverse=True,
        )[:8]

        documents.sort(key=lambda d: d["_mtime"], reverse=True)
        recent = documents[:5]
        for doc in documents:
            doc.pop("_mtime", None)

        by_category = Counter(d["category"] for d in documents)

        # 3. Статус LLM-провайдера
        llm_online = False
        llm_model_available = False
        if LLM_PROVIDER == "deepseek":
            if DEEPSEEK_API_KEY:
                try:
                    req = _urlreq.Request(
                        f"{DEEPSEEK_BASE_URL}/models",
                        headers={"Authorization": f"Bearer {DEEPSEEK_API_KEY}"},
                    )
                    with _urlreq.urlopen(req, timeout=3) as resp:
                        payload = _json.loads(resp.read().decode("utf-8"))
                        model_names = [m.get("id", "") for m in payload.get("data", [])]
                        llm_online = True
                        llm_model_available = (not model_names) or any(
                            n == LLM_MODEL or n.startswith(LLM_MODEL) for n in model_names
                        )
                except Exception as e:
                    print(f"DeepSeek API check failed: {e}")
                    llm_online = False
                    llm_model_available = False
        else:
            try:
                with _urlreq.urlopen(f"{OLLAMA_BASE_URL}/api/tags", timeout=1.5) as resp:
                    payload = _json.loads(resp.read().decode("utf-8"))
                    model_names = [m.get("name", "") for m in payload.get("models", [])]
                    llm_online = True
                    llm_model_available = any(n == LLM_MODEL or n.startswith(LLM_MODEL) for n in model_names)
            except Exception:
                llm_online = False
                llm_model_available = False

        return {
            "articles": {
                "total": len(documents),
                "byCategory": dict(by_category),
            },
            "index": {
                "totalChunks": total_chunks,
                "indexedFiles": len(indexed_current),
                "unindexedFiles": len(current_file_set - indexed_current),
                "staleChunks": stale_chunks,
                "staleFiles": len(stale_files),
                "topDocuments": [
                    {"id": d["id"], "title": d["title"], "category": d["category"], "chunks": d["chunks"]}
                    for d in top_documents
                ],
            },
            "recent": [
                {"id": d["id"], "title": d["title"], "category": d["category"], "updated": d["updated"]}
                for d in recent
            ],
            "llm": {
                "provider": LLM_PROVIDER,
                "online": llm_online,
                "model": LLM_MODEL,
                "modelAvailable": llm_model_available,
            },
        }
    except Exception as e:
        print(f"Error building stats: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/articles/{filename}")
async def get_article(filename: str):
    if ".." in filename or filename.startswith("/"):
        raise HTTPException(status_code=400, detail="Invalid filename")
    
    file_path = os.path.join(PROCESSED_DOCS_DIR, filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Article not found")
    
    try:
        with open(file_path, "r", encoding="utf-8") as f:
            content = f.read()
        updated = datetime.fromtimestamp(os.path.getmtime(file_path)).strftime("%d.%m.%Y")
        return {"filename": filename, "content": content, "lastUpdated": updated}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/articles/{filename}")
async def update_article(filename: str, payload: ArticleUpdate):
    if ".." in filename or filename.startswith("/"):
        raise HTTPException(status_code=400, detail="Invalid filename")

    file_path = os.path.join(PROCESSED_DOCS_DIR, filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Article not found")

    if not payload.content.strip():
        raise HTTPException(status_code=400, detail="Article content is empty")

    try:
        with open(file_path, "w", encoding="utf-8") as f:
            f.write(payload.content)

        # Переиндексация: старые чанки файла удаляются в index_single_article
        index_single_article(filename, payload.content)

        updated = datetime.fromtimestamp(os.path.getmtime(file_path)).strftime("%d.%m.%Y")
        print(f"Updated article: {filename}")
        return {"status": "success", "filename": filename, "lastUpdated": updated}
    except Exception as e:
        print(f"Error updating article: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/articles/{filename}/summary")
async def get_article_summary(filename: str, request: SummaryRequest):
    if ".." in filename or filename.startswith("/"):
        raise HTTPException(status_code=400, detail="Invalid filename")
    
    file_path = os.path.join(PROCESSED_DOCS_DIR, filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Article not found")
    
    try:
        with open(file_path, "r", encoding="utf-8") as f:
            content = f.read()
            
        # Промпт для режима "Ответ на вопрос"
        query_prompt_text = """
Ты — ИИ-эксперт базы знаний BlackTyres. Пользователь задал вопрос к этой статье.
Твоя задача — дать прямой и краткий ответ (2-4 предложения) именно на этот вопрос, основываясь ТОЛЬКО на тексте статьи.

ПРАВИЛА:
1. Если в статье нет ответа на этот конкретный вопрос, кратко напиши: "В этой статье нет прямой информации по вашему вопросу, но вот основные моменты:" и перечисли 3 ключевых факта.
2. Очищай текст от ссылок и Markdown-якорей. Расшифровывай ШЦ/ППВ.
3. Не используй эмодзи.

КОНТЕКСТ СТАТЬИ:
{context}

ВОПРОС ПОЛЬЗОВАТЕЛЯ:
{query}
"""

        # Промпт для режима "Ключевые советы" (когда вопроса нет)
        general_prompt_text = """
Ты — старший эксперт базы знаний BlackTyres. Твоя задача — дать краткие, практические советы коллеге, который открыл эту инструкцию.
Не перечисляй шаги алгоритма, а подсвети ТОЛЬКО САМОЕ ВАЖНОЕ: с чего начать, где нельзя ошибиться и какой финальный штрих необходим.

ПРАВИЛА ОПЫТНОГО НАСТАВНИКА:
1. ПРАВИЛА ЯЗЫКА: Используй только общеупотребительные русские слова из словарей. СТРОГО ЗАПРЕЩЕНО выдумывать новые глаголы (никаких "обогатьте", "нужностей" и т.д.). Используй простые формы: заполните, проверьте, отправьте.
2. Пиши ЖИВЫМ человеческим языком. Избегай канцеляризмов (никаких "процедур реализации" и т.д.).
3. СТРОГО ЗАПРЕЩЕНО: писать "в тексте не указано", "предполагается", "информации нет". Если факта нет — не упоминай его.
4. Используй структуру (4-5 пунктов макс):
   - **С чего начать:** (первый ключевой шаг)
   - **Критически важно:** (главный "подводный камень")
   - **Взаимодействие с другими отделами:** (если нужно участие других отделов, укажи, с каким отделом и что именно нужно)
   - **Финал:** (что проверить в самом конце)
5. Расшифровывай ШЦ/ППВ. Очищай текст от ссылок и якорей.
6. Не используй эмодзи и не начинай ответ с приветствия или заголовка.

КОНТЕКСТ СТАТЬИ:
{context}
"""

        summary_llm = create_llm(0.1)
        
        if request.query and len(request.query.strip()) > 0:
            prompt = ChatPromptTemplate.from_template(query_prompt_text)
            chain = prompt | summary_llm
            result_stream = chain.astream({"context": content[:30000], "query": request.query})
        else:
            prompt = ChatPromptTemplate.from_template(general_prompt_text)
            chain = prompt | summary_llm
            result_stream = chain.astream({"context": content[:30000]})
        
        # STREAMING GENERATOR
        async def generate_summary():
            async for chunk in result_stream:
                content_chunk = chunk.content if hasattr(chunk, 'content') else str(chunk)
                if content_chunk:
                    yield content_chunk

        return StreamingResponse(generate_summary(), media_type="text/plain")
        
    except Exception as e:
        print(f"Error generating summary: {e}")
        raise HTTPException(status_code=500, detail=str(e))

def _article_meta(filename: str) -> dict:
    """Метаданные документа для карточки источника."""
    file_path = os.path.join(PROCESSED_DOCS_DIR, filename)
    prefix_categories = {
        "INF_": "Инструкции",
        "REG_": "Регламенты",
        "DOC_": "Документы",
        "PRK_": "Приказы",
    }
    title = filename.replace(".md", "").replace("_", " ").title()
    try:
        with open(file_path, "r", encoding="utf-8") as fh:
            first_line = fh.readline().strip()
            if first_line:
                title = first_line.lstrip("# ").replace("\\", "")
    except Exception:
        pass
    try:
        updated = datetime.fromtimestamp(os.path.getmtime(file_path)).strftime("%d.%m.%Y")
    except Exception:
        updated = ""
    return {
        "id": filename,
        "title": title,
        "category": prefix_categories.get(filename[:4], "Инструкции"),
        "updated": updated,
    }


AMBIGUOUS_PROMPT = """
Ты — ИИ-ассистент базы знаний BlackTyres. По запросу найдено несколько тем.
Перечисли их кратко, чтобы пользователь уточнил выбор.

СЛОВАРЬ РАСШИФРОВКИ:
- ШЦ = Шинный центр
- ППВ = Партнерский пункт выдачи

ПРАВИЛА:
- Используй только смысловые названия тем. При наличии ШЦ/ППВ расшифровывай их (например, "Новый Шинный центр").
- Без названий файлов, расширений (.md) или ссылок.
- Формат: "Найдено несколько вариантов. Уточните, что вас интересует:\n- Тема 1\n- Тема 2"

КОНТЕКСТ:
{context}

ВОПРОС:
{question}
"""


ASK_PROMPT = """
Ты — ИИ-ассистент базы знаний BlackTyres. Твоя цель — выдать ПЛАН (алгоритм) действий.

СЛОВАРЬ РАСШИФРОВКИ:
- ШЦ = Шинный центр
- ППВ = Партнерский пункт выдачи

ПРАВИЛА:
1. Начни ответ с одной короткой вводной фразы: "Вы ищете инструкцию как [ПОЛНОЕ название темы из контекста, расшифруй ШЦ/ППВ]. Вот что нужно сделать:"
2. Если в контексте в разделе "### ОСНОВНОЙ ПЛАН (АЛГОРИТМ)" есть список пунктов, твой ответ ДОЛЖЕН состоять именно из этих этапов.
3. Используй ОРИГИНАЛЬНЫЕ названия этапов (например, "Заведение ППВ в 1С"). 
4. ОЧИЩАЙ названия этапов от любых ссылок и форматирования Markdown (никаких скобок [] и якорей #). Ответ должен быть обычным текстом.
5. Если пользователь спросил общую инструкцию ("как создать новый..."), выдай полный список из алгоритма.
6. Детали из раздела "ДЕТАЛЬНЫЕ ИНСТРУКЦИИ" добавляй только если они критически важны, и делай это ОЧЕНЬ кратко внутри пунктов.
7. Список этапов должен начинаться сразу после вводной фразы, с №1. Один пункт — одна строка.
8. НИКАКИХ приветствий ("Здравствуйте") или упоминаний источников в тексте.

КОНТЕКСТ:
{context}

ВОПРОС:
{question}
"""


def _prepare_ask(query: str) -> dict:
    """Поиск по базе знаний: выбирает документы, собирает контекст и промпт."""
    query_lower = query.lower()
    stop_words_list = ["как", "сделать", "добавить", "создать", "инструкция", "помощь"]
    query_words = [w for w in query_lower.split() if len(w) >= 3 and w not in stop_words_list]

    print(f"Query received: {query}")
    print(f"Significant words for title search: {query_words}")

    # 1. Поиск приоритетных файлов по названию (STEM-LIKE)
    all_files = [f for f in os.listdir(PROCESSED_DOCS_DIR) if f.endswith(".md")]
    priority_files = {}

    for fname in all_files:
        fname_clean = fname.lower().replace(".md", "").replace("-", " ").replace("_", " ")
        match_count = 0
        for word in query_words:
            if word in fname_clean or any(word[:4] in part for part in fname_clean.split()):
                match_count += 1
        if match_count > 0:
            bonus = (match_count ** 2) * 40 + 10
            priority_files[fname] = bonus

    # 2. Векторный поиск
    docs = vectorstore.similarity_search(query, k=15)

    # 3. Анализ релевантности и конфликтов
    file_stats = {}
    for d in docs:
        fname = d.metadata.get("filename")
        bonus = priority_files.get(fname, 0)
        file_stats[fname] = file_stats.get(fname, 0) + 1 + bonus

    sorted_files = sorted(file_stats.keys(), key=lambda x: file_stats[x], reverse=True)

    print("--- DEBUG WEIGHTS ---")
    for f in sorted_files[:5]:
        print(f"File: {f}, Weight: {file_stats[f]}")

    is_ambiguous = False
    primary_files = sorted_files[:1]

    if len(sorted_files) > 1:
        weight1 = file_stats[sorted_files[0]]
        weight2 = file_stats[sorted_files[1]]
        if weight2 > weight1 * 0.9:
            is_ambiguous = True
            primary_files = sorted_files[:3]

    print(f"Is Ambiguous: {is_ambiguous}, Primary Files: {primary_files}")

    # 4. Сбор контекста
    context_parts = []
    sources = []
    for filename in primary_files:
        res = vectorstore.get(where={
            "$and": [
                {"filename": {"$eq": filename}},
                {"chunk_index": {"$eq": 0}}
            ]
        })
        if res and res["documents"]:
            context_parts.append(f"### ОСНОВНОЙ ПЛАН (АЛГОРИТМ) ИЗ {filename}:\n{res['documents'][0]}")

        if not is_ambiguous:
            leader_chunks = [d for d in docs if d.metadata.get("filename") == filename]
            details_text = "\n\n".join([d.page_content for d in leader_chunks[:5]])
            if details_text:
                context_parts.append(f"### ДЕТАЛЬНЫЕ ИНСТРУКЦИИ К ЭТАПАМ:\n{details_text}")

        sources.append(filename)

    return {
        "context": "\n\n".join(context_parts),
        "sources": list(dict.fromkeys(sources)),
        "is_ambiguous": is_ambiguous,
        "prompt_text": AMBIGUOUS_PROMPT if is_ambiguous else ASK_PROMPT,
    }


@app.post("/ask", response_model=AskResponse)
async def ask_llm(request: QueryRequest):
    try:
        prepared = _prepare_ask(request.query)
        prompt = ChatPromptTemplate.from_template(prepared["prompt_text"])
        chain = prompt | llm
        result = chain.invoke({"context": prepared["context"], "question": request.query})
        answer = result.content if hasattr(result, "content") else str(result)
        print(f"AI Answer Generated:\n{answer}\n{'-'*40}")
        return AskResponse(answer=answer.strip(), sources=prepared["sources"])
    except Exception as e:
        print(f"Error in /ask: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/ask/stream")
async def ask_llm_stream(request: QueryRequest):
    """То же, что /ask, но ответ отдаётся потоком NDJSON: meta → delta… → done."""
    import json as _json

    try:
        prepared = _prepare_ask(request.query)
    except Exception as e:
        print(f"Error preparing /ask/stream: {e}")
        raise HTTPException(status_code=500, detail=str(e))

    meta = {
        "type": "meta",
        "ambiguous": prepared["is_ambiguous"],
        "sources": [_article_meta(s) for s in prepared["sources"]],
    }

    async def event_stream():
        yield _json.dumps(meta, ensure_ascii=False) + "\n"
        try:
            prompt = ChatPromptTemplate.from_template(prepared["prompt_text"])
            chain = prompt | llm
            async for chunk in chain.astream({"context": prepared["context"], "question": request.query}):
                text = chunk.content if hasattr(chunk, "content") else str(chunk)
                if text:
                    yield _json.dumps({"type": "delta", "text": text}, ensure_ascii=False) + "\n"
            print(f"AI stream answer completed for: {request.query}")
            yield _json.dumps({"type": "done"}) + "\n"
        except Exception as e:
            print(f"Error in /ask/stream: {e}")
            yield _json.dumps({"type": "error", "detail": str(e)}, ensure_ascii=False) + "\n"

    return StreamingResponse(event_stream(), media_type="application/x-ndjson")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
