"""
Resume section detection logic.
"""

def detect_sections(text: str):
    """
    Identifies common resume sections using keyword matching.
    """
    if not text:
        return {}
    normalized_text = text.lower()
    
    # We use a dict of lists for easier maintenance
    keywords = {
        "experience": ["experience", "work history", "employment", "internship", "professional background", "career", "professional history"],
        "education": ["education", "academic", "university", "college", "degree", "qualification", "educational background"],
        "skills": ["skills", "technical skills", "competencies", "toolkit", "expertise", "technological skills"],
        "projects": ["projects", "personal projects", "academic projects", "github", "portfolio", "key projects", "notable projects"],
        "summary": ["summary", "profile", "objective", "about me", "professional summary", "career objective"],
        "certifications": ["certification", "certifications", "certificate", "certified", "credentials", "licenses", "courses"],
        "achievements": ["achievement", "achievements", "accomplishments", "honors", "awards", "recognition", "prize"]
    }
    
    results = {}
    for section, keys in keywords.items():
        results[section] = any(k in normalized_text for k in keys)
        
    return results
