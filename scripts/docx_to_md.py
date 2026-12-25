import mammoth
import os
import sys
import re

def convert_docx_to_md(docx_path, output_md_path, image_dir, manual_type):
    if not os.path.exists(image_dir):
        os.makedirs(image_dir)
        
    image_counter = 0
    
    manual_type_safe = manual_type.replace(" ", "_")
    
    def convert_image(image):
        nonlocal image_counter
        image_counter += 1
        
        # Try to determine extension
        content_type = image.content_type
        extension = "png"
        if content_type == "image/jpeg":
            extension = "jpg"
        elif content_type == "image/png":
            extension = "png"
        elif content_type == "image/gif":
            extension = "gif"
            
        image_filename = f"{manual_type_safe}_{image_counter:03d}.{extension}"
        image_path = os.path.join(image_dir, image_filename)
        
        with image.open() as image_bytes:
            with open(image_path, "wb") as f:
                f.write(image_bytes.read())
        
        return {
            "src": f"../../assets/images/{manual_type_safe}/{image_filename}"
        }

    with open(docx_path, "rb") as docx_file:
        result = mammoth.convert_to_markdown(
            docx_file, 
            convert_image=mammoth.images.img_element(convert_image)
        )
        markdown = result.value
        
        # --- POST-PROCESSING ---
        
        # 1. Clean up common mammoth escapings early
        markdown = markdown.replace("\\.", ".")
        markdown = markdown.replace("\\(", "(")
        markdown = markdown.replace("\\)", ")")
        markdown = markdown.replace("\\_", "_")
        markdown = markdown.replace("\\-", "-")
        markdown = markdown.replace("\\+", "+")
        markdown = markdown.replace("\\!", "!")
        
        # 2. REMOVE ABSOLUTE WINDOWS PATHS from image alt texts (e.g. ![D:\path\..])
        markdown = re.sub(r'!\[[a-zA-Z]:\\.*?\]', '![]', markdown)
        
        # 3. Fix headers and anchors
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
        
        markdown = "\n".join(processed_lines)
        
        # Ensure directory exists
        os.makedirs(os.path.dirname(output_md_path), exist_ok=True)
        
        with open(output_md_path, "w", encoding="utf-8") as md_file:
            md_file.write(markdown)
            
        for message in result.messages:
            print(f"Mammoth message: {message}")
            
    print(f"Conversion complete. Markdown saved to {output_md_path}")
    print(f"Extracted {image_counter} images to {image_dir}")

if __name__ == "__main__":
    if len(sys.argv) < 5:
        docx_path = "docs/raw/1С и Админка. Создание ШЦ.docx"
        output_md_path = "docs/processed/1c_admin_shc.md"
        image_dir = "assets/images"
        manual_type = "1c_admin_shc"
    else:
        docx_path = sys.argv[1]
        output_md_path = sys.argv[2]
        image_dir = sys.argv[3]
        manual_type = sys.argv[4]
    
    convert_docx_to_md(docx_path, output_md_path, image_dir, manual_type)
