
import sys
import os

# Add current directory to path so imports work
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

try:
    import res2
    import res10
except ImportError as e:
    print(f"Import Error: {e}")
    sys.exit(1)

def debug_resume(file_path):
    print(f"--- Debugging Resume: {file_path} ---")
    
    if not os.path.exists(file_path):
        print("File not found.")
        return

    with open(file_path, "rb") as f:
        pdf_bytes = f.read()

    print("\n[1] Extracting Text (res2.extract_text_from_pdf)...")
    text = res2.extract_text_from_pdf(pdf_bytes)
    print("-" * 40)
    print(text[:1000] + "..." if len(text) > 1000 else text) # Print first 1000 chars
    print("-" * 40)

    print("\n[2] Identifying Sections (res10._get_sections)...")
    sections = res10._get_sections(text)
    print("Detected Sections:", sections.keys())
    
    if "projects" in sections:
        print("\n[3] 'Projects' Section Content:")
        print("-" * 20)
        print(sections["projects"])
        print("-" * 20)
        
        print("\n[4] Extracting Projects (res10.extract_projects)...")
        projects = res10.extract_projects(text)
        print("Extracted Projects:", projects)
    else:
        print("\n[!] 'Projects' section NOT detected.")
        print("Raw text dump to find why header was missed:")
        print(text)

if __name__ == "__main__":
    # Path to the specific uploaded resume
    resume_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "uploads", "1771331192750_SudeepDadheechResume__1_.pdf")
    debug_resume(resume_path)
