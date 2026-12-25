import os
import sys
import mammoth
import re
from slugify import slugify
from index_docs_v2 import index_all_markdowns

def clean_markdown(text):
    # Убираем экранирование точек, скобок и прочего, что любит делать mammoth
    text = text.replace('\\.', '.').replace('\\(', '(').replace('\\)', ')')
    text = text.replace('\\_', '_').replace('\\-', '-')
    # Исправляем форматирование разделов (1. <a id=...>)
    text = re.sub(r'^(\d+)\.\s+(<a id=".*?"></a>)(.*)', r'## \3 \2\n', text, flags=re.MULTILINE)
    return text

def ingest(docx_path):
    if not os.path.exists(docx_path):
        print(f"Error: {docx_path} not found")
        return

    # 1. Создаем имя на основе названия файла
    base_name = os.path.splitext(os.path.basename(docx_path))[0]
    folder_name = slugify(base_name, separator="_")
    
    img_dir = f"assets/images/{folder_name}"
    os.makedirs(img_dir, exist_ok=True)
    
    print(f"--- Processing: {base_name} ---")

    # 2. Конвертация с извлечением картинок (используем правильный аргумент convert_image)
    image_counter = 0
    def handle_image(image):
        nonlocal image_counter
        image_counter += 1
        ext = image.content_type.split("/")[-1]
        filename = f"img_{image_counter:03d}.{ext}"
        filepath = os.path.join(img_dir, filename)
        
        with image.open() as image_bytes:
            with open(filepath, "wb") as f:
                f.write(image_bytes.read())
        
        return {"src": f"../../assets/images/{folder_name}/{filename}"}

    with open(docx_path, "rb") as docx_file:
        # В mammoth аргумент называется convert_image
        result = mammoth.convert_to_markdown(docx_file, convert_image=mammoth.images.inline(handle_image))
        markdown_text = result.value
    
    # 3. Чистка текста
    final_markdown = clean_markdown(markdown_text)
    
    # 4. Сохранение
    output_path = f"docs/processed/{base_name}.md"
    with open(output_path, "w", encoding="utf-8") as f:
        f.write(final_markdown)
    
    print(f"Created: {output_path}")
    print(f"Extracted {image_counter} images to {img_dir}")

    # 5. Переиндексация базы ИИ
    print("Updating AI index...")
    index_all_markdowns("docs/processed", "vector_db/chroma", "kb_blacktyres")
    print("Done! Knowledge base updated.")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python3 scripts/ingest_doc.py path/to/document.docx")
    else:
        ingest(sys.argv[1])
