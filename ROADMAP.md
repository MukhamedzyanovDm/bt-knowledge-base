# План разработки Базы Знаний "BlackTyres Knowledge Base"

## 1. Концепция (RAG Strategy)
*   **Тексты:** Хранятся в Markdown (.md) с разметкой заголовков (H1-H3).
*   **Изображения:** Ссылки внутри Markdown ведут на `assets/images/`.
*   **Поиск:** Векторный поиск по эмбеддингам (ChromaDB) + Ключевые слова.
*   **Генерация:** Ответ LLM со ссылками на оригинальные источники.

## 2. Этапы реализации (Roadmap)

### Этап 1: Сбор и конвертация данных (Текущий этап)
- [x] Отработать парсинг PDF/Word в чистый Markdown.
- [x] Разработать стандарт именования изображений: `manual_type_image_id.jpg`.
- [ ] **Edge Cases:** Таблицы в PDF, картинки с текстом, формулы.

### Этап 2: Поисковый движок (Retrieval)
- [ ] Настройка локального эмбеддинга (например, `sentence-transformers`).
- [ ] Создание векторного хранилища (ChromaDB).
- [ ] Реализация поиска релевантных кусков текста (Context Retrieval).

### Этап 3: Backend & LLM
- [ ] Настройка FastAPI для связи UI и RAG-слоя.
- [ ] Оптимизация системного промпта для цитирования источников.
- [ ] Интеграция Ollama (Llama 3.1) для синтеза ответа.

### Этап 4: Frontend (UI/UX)
- [ ] Интеграция `react-markdown` для отрисовки БЗ.
- [ ] Реализация превью изображений в чате.
- [ ] Полнотекстовый поиск по всей базе.

## 3. Инструменты (Stack)
- **Backend:** Python (FastAPI, LangChain/LlamaIndex, ChromaDB).
- **Frontend:** React (Vite, React-Markdown, Remark-Gfm).
- **AI Engine:** Ollama (Llama 3.1:8b).
- **Data Conversion:** Pandoc, Marker, Tesseract (для OCR картинок).
