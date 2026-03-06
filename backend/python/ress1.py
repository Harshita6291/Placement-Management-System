"""
Resume section detection utilities.
"""

def detect_sections(resume_text):
    """
    Detects common resume sections.
    Returns a dictionary indicating presence of each section.
    """
    if not resume_text:
        return {}

    text = resume_text.lower()

    return {
        "summary": any(k in text for k in ["summary", "objective", "profile"]),
        "skills": "skill" in text,
        "experience": any(k in text for k in ["experience", "work experience", "internship"]),
        "education": "education" in text,
        "projects": "project" in text,
        "certifications": "certification" in text,
    }
