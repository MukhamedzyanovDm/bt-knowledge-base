import os
import re

# Define the base paths
DOCS_DIR = "docs/processed"
IMAGES_DIR = "assets/images"

def sanitize(name):
    return name.replace(" ", "_")

# Mapping of old directory names to new sanitized names
directories = [d for d in os.listdir(IMAGES_DIR) if os.path.isdir(os.path.join(IMAGES_DIR, d))]
dir_map = {d: sanitize(d) for d in directories if " " in d}

# Rename directories and files inside them
for old_dir, new_dir in dir_map.items():
    old_path = os.path.join(IMAGES_DIR, old_dir)
    new_path = os.path.join(IMAGES_DIR, new_dir)
    
    print(f"Processing directory: {old_dir} -> {new_dir}")
    
    # Rename files inside first
    for filename in os.listdir(old_path):
        if " " in filename:
            old_file_path = os.path.join(old_path, filename)
            new_file_path = os.path.join(old_path, sanitize(filename))
            print(f"  Renaming file: {filename} -> {sanitize(filename)}")
            os.rename(old_file_path, new_file_path)
    
    # Rename the directory itself
    if old_path != new_path:
        os.rename(old_path, new_path)

# Update Markdown files
for filename in os.listdir(DOCS_DIR):
    if filename.endswith(".md"):
        file_path = os.path.join(DOCS_DIR, filename)
        with open(file_path, "r", encoding="utf-8") as f:
            content = f.read()
        
        original_content = content
        
        # Replace image paths in content
        # Pattern: ![](../../assets/images/DIRNAME/FILENAME.EXT)
        for old_dir, new_dir in dir_map.items():
            # Replace the directory part
            content = content.replace(f"../../assets/images/{old_dir}/", f"../../assets/images/{new_dir}/")
            # Replace the filename part (since it was based on the old directory name)
            content = content.replace(f"{old_dir} ", f"{new_dir}_") # Handles space between name and number
        
        if content != original_content:
            print(f"Updating Markdown file: {filename}")
            with open(file_path, "w", encoding="utf-8") as f:
                f.write(content)
        
        # Also rename the Markdown file itself if it has spaces
        if " " in filename:
            new_filename = sanitize(filename)
            new_file_path = os.path.join(DOCS_DIR, new_filename)
            print(f"Renaming Markdown file: {filename} -> {new_filename}")
            os.rename(file_path, new_file_path)

print("Finished renaming and updating paths.")
