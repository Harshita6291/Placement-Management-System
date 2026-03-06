"""
Personal information and academic metrics extraction from resume text.
Enhanced v2: Extracts name, email, phone, github, linkedin, branch, course, year, education details.
"""

import re
try:
    import spacy
except ImportError:
    spacy = None

from typing import Dict, Optional, List, Any

# Load spaCy model lazily
nlp = None
if spacy:
    try:
        nlp = spacy.load("en_core_web_sm")
    except OSError:
        try:
            from spacy.cli import download
            download("en_core_web_sm")
            nlp = spacy.load("en_core_web_sm")
        except Exception as e:
            print(f"[Warning] spaCy model load failed: {e}. Name extraction will be limited.")
            nlp = None

# --- Branch / Department mapping ---
BRANCH_KEYWORDS = {
    "Computer Science": ["computer science", "cse", "cs", "computer engineering", "computing"],
    "Information Technology": ["information technology", "it"],
    "Electronics": ["electronics", "ece", "eee", "electrical", "electronics and communication"],
    "Mechanical": ["mechanical", "mech"],
    "Civil": ["civil"],
    "Chemical": ["chemical"],
    "Biotechnology": ["biotechnology", "biotech"],
    "Data Science": ["data science", "data analytics"],
    "Artificial Intelligence": ["artificial intelligence", " ai ", "machine learning"],
    "Aeronautical": ["aeronautical", "aerospace"],
    "Automobile": ["automobile", "automotive"],
}

COURSE_KEYWORDS = {
    "BTECH": ["b.tech", "btech", "b tech", "bachelor of technology"],
    "BE": ["b.e", "bachelor of engineering"],
    "BSC": ["b.sc", "bsc", "bachelor of science"],
    "BCA": ["bca", "bachelor of computer application"],
    "MCA": ["mca", "master of computer application"],
    "MTECH": ["m.tech", "mtech", "m tech", "master of technology"],
    "MBA": ["mba", "master of business"],
    "BA": ["b.a", " ba ", "bachelor of arts"],
    "BA Hons": ["ba hons", "b.a. hons", "bachelor of arts hons"],
    "MSC": ["m.sc", "msc", "master of science"],
    "PHD": ["ph.d", "phd", "doctor of philosophy"],
}

YEAR_PATTERNS = [
    r"(?:expected|graduating|graduation)[:\s]*(?:in\s*)?(\d{4})",
    r"(\d{4})\s*[-–]\s*(?:present|current|ongoing|pursuing)",
    r"(?:batch|class)\s*(?:of\s*)?(\d{4})",
    r"(\d{4})\s*[-–]\s*(\d{4})",  # e.g. 2020-2024
]


def extract_personal_info(text: str) -> Dict[str, Optional[str]]:
    """
    Extracts name, email, phone, github, linkedin from resume text.
    """
    info: Dict[str, Optional[str]] = {
        "name": None,
        "email": None,
        "phone": None,
        "github": None,
        "linkedin": None
    }
    
    if not text:
        return info
        
    lines = [line.strip() for line in text.split("\n") if line.strip()]

    # 1. Email
    email_match = re.search(r"[\w\.-]+@[\w\.-]+\.\w+", text)
    if email_match:
        info["email"] = email_match.group(0).lower()

    # 2. Phone (Indian + international)
    phone_pattern = r"(\+91[\s-]?)?(\b[6-9]\d{3}[\s-]?\d{3}[\s-]?\d{3}\b)"
    phone_match = re.search(phone_pattern, text)
    if phone_match:
        raw_phone = re.sub(r"\D", "", phone_match.group(0))
        if len(raw_phone) == 12 and raw_phone.startswith("91"):
            info["phone"] = raw_phone[2:]
        elif len(raw_phone) == 10:
            info["phone"] = raw_phone
        
    # 3. GitHub & LinkedIn
    github_match = re.search(r"(?:https?://)?(?:www\.)?github\.com/([a-zA-Z0-9-]+)", text, re.IGNORECASE)
    if github_match:
        info["github"] = f"https://github.com/{github_match.group(1).lower()}"

    linkedin_match = re.search(r"(?:https?://)?(?:www\.)?linkedin\.com/in/([a-zA-Z0-9-]+)", text, re.IGNORECASE)
    if linkedin_match:
        info["linkedin"] = f"https://linkedin.com/in/{linkedin_match.group(1).lower()}"

    # 4. Name Extraction (Multi-strategy, robust)
    stop_keywords = [
        "resume", "cv", "curriculum", "vitae", "contact", "email", "phone",
        "address", "objective", "summary", "profile", "education", "experience",
        "skills", "projects", "certifications", "achievements", "references",
        "declaration", "personal", "details", "information", "portfolio",
        "career", "about", "me", "intern", "developer", "engineer",
    ]
    
    # Common tech terms that shouldn't be mistaken for names
    tech_terms = [
        "python", "java", "javascript", "react", "node", "angular", "express",
        "mongodb", "mysql", "html", "css", "docker", "aws", "azure", "git",
        "github", "linkedin", "http", "www", "com", "org", "net",
    ]

    def _is_valid_name(text_candidate: str) -> bool:
        """Check if a string looks like a person's name."""
        words = text_candidate.strip().split()
        if len(words) < 2 or len(words) > 5:
            return False
        # All words should be mostly alphabetic
        for w in words:
            cleaned = w.strip(".,;:-'")
            if not cleaned:
                return False
            if any(char.isdigit() for char in cleaned):
                return False
            if "@" in cleaned or "/" in cleaned or "\\" in cleaned:
                return False
        # Should not be a section header or tech term
        lower = text_candidate.lower()
        if any(k in lower for k in stop_keywords):
            return False
        if any(k in lower for k in tech_terms):
            return False
        # Should not contain special characters
        if re.search(r'[|•●▪\[\]{}()@#$%^&*+=<>]', text_candidate):
            return False
        # At least first word should be capitalized
        if not words[0][0].isupper():
            return False
        return True

    potential_names = []
    
    # Strategy 1: First few non-trivial lines (most resumes start with the name)
    for i, line in enumerate(lines[:7]):
        clean_line = line.strip()
        # Skip empty, email, phone, URL lines
        if not clean_line:
            continue
        if "@" in clean_line or "http" in clean_line.lower() or "github" in clean_line.lower():
            continue
        if re.search(r'\d{5,}', clean_line):  # phone numbers
            continue
        if "linkedin" in clean_line.lower():
            continue
        
        # Check if the line looks like a name
        if _is_valid_name(clean_line):
            potential_names.append(clean_line)
            if i < 3:  # High confidence if in first 3 lines
                break

    # Strategy 2: spaCy NER
    if nlp:
        try:
            doc = nlp(text[:1500])
            for ent in doc.ents:
                if ent.label_ == "PERSON":
                    candidate = ent.text.strip()
                    if _is_valid_name(candidate):
                        # If spaCy found a name in the first part, prioritize it
                        if candidate not in potential_names:
                            potential_names.insert(0 if not potential_names else 1, candidate)
                        break
        except Exception:
            pass

    if potential_names:
        # Pick the best candidate — prefer the one found earliest in text
        name = potential_names[0]
        # Clean up: remove trailing punctuation, extra spaces
        name = re.sub(r'[,;:\.\-]+$', '', name).strip()
        name = " ".join(name.split())  # normalize whitespace
        info["name"] = name.title()

    return info


def extract_education_details(text: str) -> Dict[str, Optional[str]]:
    """
    Extracts branch, course, and year from resume education section.
    """
    result: Dict[str, Optional[str]] = {
        "branch": None,
        "course": None,
        "year": None,
    }
    
    if not text:
        return result
    
    text_lower = text.lower()
    
    # 1. Course detection
    for course_name, keywords in COURSE_KEYWORDS.items():
        for kw in keywords:
            if kw in text_lower:
                result["course"] = course_name
                break
        if result["course"]:
            break
    
    # 2. Branch detection
    for branch_name, keywords in BRANCH_KEYWORDS.items():
        for kw in keywords:
            if kw in text_lower:
                result["branch"] = branch_name
                break
        if result["branch"]:
            break
    
    # 3. Year detection: try to find graduation year / batch
    for pattern in YEAR_PATTERNS:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            # Get the last group that matched a year
            groups = [g for g in match.groups() if g and g.isdigit() and 2015 <= int(g) <= 2035]
            if groups:
                grad_year = int(groups[-1])  # take the latest year as graduation year
                import datetime
                current_year = datetime.datetime.now().year
                year_diff = grad_year - current_year
                if year_diff <= 0:
                    result["year"] = "4th"  # Already graduated
                elif year_diff == 1:
                    result["year"] = "3rd"
                elif year_diff == 2:
                    result["year"] = "2nd"
                elif year_diff >= 3:
                    result["year"] = "1st"
                break
    
    return result


def extract_academic_metrics(text: str) -> Dict[str, float]:
    """
    Extracts CGPA, SSC (10th), HSC (12th), and Aptitude-related marks from text.
    """
    metrics = {"cgpa": 0.0, "ssc": 0.0, "hsc": 0.0, "aptitude": 0.0}
    if not text:
        return metrics

    text_norm = text.replace(':', ' ').replace('-', ' ').replace('(', ' ').replace(')', ' ')

    # 1. CGPA
    cgpa_patterns = [
        r"(?:CGPA|GPA|Aggregate|CPI)[:\s]*(\d+(?:\.\d+)?)",
        r"(\d+(?:\.\d+)?)\s*(?:/|out of)\s*10(?:\.0)?",
        r"(\d+(?:\.\d+)?)\s*CGPA",
        r"score\s*of\s*(\d+(?:\.\d+)?)\s*in\s*grad"
    ]
    for pattern in cgpa_patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            try:
                val = float(match.group(1))
                if 0 < val <= 10:
                    metrics["cgpa"] = val
                    break
                elif 10 < val < 100:
                    metrics["cgpa"] = val / 10.0
                    break
            except: continue

    # 2. SSC
    ssc_patterns = [
        r"(?:10th|Xth|SSC|Secondary|High School)[:\s-]*(\d+(?:\.\d+)?)\s*(?:%|percent)",
        r"(\d+(?:\.\d+)?)\s*%\s*(?:in|at)\s*(?:10th|Xth|SSC)",
        r"(?:10th|Xth)[:\s-]*(\d+(?:\.\d+)?)\s*(?:/|out of)\s*10"
    ]
    for pattern in ssc_patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            try:
                val = float(match.group(1))
                if val <= 10: val = val * 9.5
                if 40 <= val <= 100:
                    metrics["ssc"] = val
                    break
            except: continue

    # 3. HSC
    hsc_patterns = [
        r"(?:12th|XIIth|HSC|Higher Secondary|Inter)[:\s-]*(\d+(?:\.\d+)?)\s*(?:%|percent)",
        r"(\d+(?:\.\d+)?)\s*%\s*(?:in|at)\s*(?:12th|XIIth|HSC)",
        r"(?:12th|XIIth)[:\s-]*(\d+(?:\.\d+)?)\s*(?:/|out of)\s*10"
    ]
    for pattern in hsc_patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            try:
                val = float(match.group(1))
                if val <= 10: val = val * 9.5
                if 40 <= val <= 100:
                    metrics["hsc"] = val
                    break
            except: continue

    # 4. Aptitude
    apt_patterns = [
        r"(?:Aptitude|AMCAT|CoCubes|eLitmus)[:\s]*(\d+(?:\.\d+)?)",
        r"Aptitude\s*Score[:\s]*(\d+(?:\.\d+)?)",
        r"percentile[:\s]*(\d+(?:\.\d+)?)",
    ]
    for pattern in apt_patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            try:
                val = float(match.group(1))
                if 50 <= val <= 100:
                    metrics["aptitude"] = val
                    break
            except: continue
            
    return metrics
