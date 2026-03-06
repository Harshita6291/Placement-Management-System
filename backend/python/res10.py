"""
Advanced project extraction and experience parsing logic.
Uses strict section detection to prevent cross-contamination between
Projects, Experience, Certifications, and Achievements.
v3.0: Ultra-robust section detection with regex fuzzy matching,
      handles ALL resume formats including PDFs with weird spacing.
"""

import re
from typing import List, Dict, Any

# Common technology keywords for matching
TECH_KEYWORDS = [
    "python", "javascript", "typescript", "react", "node.js", "express", "mongodb",
    "postgresql", "mysql", "docker", "kubernetes", "aws", "azure", "gcp", "java",
    "spring boot", "c++", "c#", "rust", "go", "php", "laravel", "vue.js", "angular",
    "tailwind", "bootstrap", "redis", "firebase", "graphql", "rest api", "redux",
    "next.js", "flask", "django", "pytorch", "tensorflow", "opencv", "scikit-learn",
    "pandas", "numpy", "power bi", "tableau", "spark", "hadoop", "kafka", "html", "css",
    "mern", "mean", "stack", "lamp", "flutter", "react native", "swift", "kotlin"
]

# --- GLOBAL CONSTANTS ---
MONTH_NAMES = r"(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)"
DATE_VAL = rf"(?:{MONTH_NAMES}\s*\d{{2,4}}|\d{{1,2}}/\d{{2,4}}|\d{{4}})"
# Main pattern for date ranges (e.g. "Aug 2021 - Present" or "08/2021 to 01/2023")
DATE_PATTERN = rf"{DATE_VAL}\s*(?:[\-–—to\s]+)\s*(?:{DATE_VAL}|Present|Current|Till\s+Date|Ongoing)"
# Fallback pattern for single dates
SINGLE_DATE_PATTERN = rf"\b{DATE_VAL}\b"
CERT_CODE_PATTERN = r'\([A-Z0-9-]{3,10}\)'

# Semantic synonym mapping for universal section detection
SECTION_MAPPING = {
    "experience": ["experience", "work history", "professional exp", "internships", "employment", "background", "career", "professional background", "work experience", "professional experience", "internship", "employment history", "professional summary", "internship experience", "industrial training", "clinical rotation", "residency", "pro bono", "teaching experience", "relevant experience", "industry experience"],
    "projects": ["projects", "personal projects", "academic projects", "technical projects", "key projects", "past projects", "academic undertakings", "side projects", "project work", "major projects", "research projects", "selected projects", "project experience", "capstone projects"],
    "education": ["education", "academic qualification", "academic history", "scholastic", "qualifications", "academic details", "educational qualification", "academic details", "academic qualifications", "degrees", "educational background"],
    "certifications": ["certifications", "licenses", "certificates", "courses", "professional certs", "training", "accreditations", "certification & courses", "certifications and courses", "professional certifications", "online courses", "training & certifications", "courses & certifications", "certifications & training", "professional development", "moocs", "online certifications", "certification", "certificate", "course work", "coursework"],
    "skills": ["skills", "technical skills", "competencies", "technologies", "core competencies", "tools", "expertise", "soft skills", "key skills", "proficiencies", "technical expertise"],
    "achievements": ["achievements", "honors", "awards", "accomplishments", "extra-curricular", "positions of responsibility", "leadership", "recognitions", "honors & awards", "awards & achievements", "publications", "scholarships", "fellowships", "volunteer experience", "volunteering"],
    "other": ["summary", "contact", "about me", "references", "declaration", "objective", "profile", "languages", "hobbies", "interests", "personal information", "personal details", "profile summary", "career objective"]
}


def _extract_techs(text: str) -> List[str]:
    found = []
    l = str(text).lower()
    for tech in TECH_KEYWORDS:
        if re.search(r"\b" + re.escape(tech) + r"\b", l):
            found.append(tech)
    return sorted(list(set(found)))


def _clean_title(text: str) -> str:
    """Removes dates, links, and special chars from a title line."""
    t = re.sub(DATE_PATTERN, "", text, flags=re.IGNORECASE)
    t = re.sub(SINGLE_DATE_PATTERN, "", t, flags=re.IGNORECASE)
    t = re.sub(r"https?://\S+|www\.\S+|github\.com/\S+", "", t)
    t = re.sub(r"\[.*?\]|\(.*?\)", "", t)
    t = re.split(r"\s*[|—–]\s*", t)[0]
    return t.strip(" -–—|:.,•●▪*●○\t")


def _normalize_header_text(text: str) -> str:
    """
    Aggressively normalizes header text so that varied PDF encodings
    (extra spaces, mixed case, special unicode, trailing colons/dashes)
    can still be matched.

    Examples:
        'E X P E R I E N C E'  →  'experience'
        'CERTIFICATIONS:'      →  'certifications'
        'Work  Experience  '   →  'work experience'
        'P R O J E C T S'     →  'projects'
    """
    s = text.strip()
    # Remove trailing colons, dashes, pipes
    s = re.sub(r'[\s:—–\-|]+$', '', s)
    s = re.sub(r'^[\s:—–\-|]+', '', s)
    # Lowercase
    s = s.lower()

    # Detect spaced-out letters: if most characters are single letters separated by spaces
    # e.g. "E X P E R I E N C E" → "experience"
    words = s.split()
    if len(words) >= 3:
        single_letters = sum(1 for w in words if len(w) == 1 and w.isalpha())
        if single_letters >= len(words) * 0.7:
            # This is likely spaced-out letters
            s = ''.join(w for w in words if len(w) == 1)
    
    # Collapse all whitespace
    s = ' '.join(s.split())
    # Remove special unicode characters that PDFs sometimes inject
    s = re.sub(r'[^\w\s&]', '', s)
    s = ' '.join(s.split())
    return s


def _classify_header(line: str) -> str:
    """
    Classify a header line into one of the categories defined in SECTION_MAPPING.
    
    v3.0: Uses aggressive normalization + regex substring matching
    to handle all resume formats.
    """
    s = _normalize_header_text(line)
    
    if not s or len(s.split()) > 6:
        return ""

    # 1. Exact match in our defined lists
    for section_key, keywords in SECTION_MAPPING.items():
        for kw in keywords:
            normalized_kw = _normalize_header_text(kw)
            if s == normalized_kw:
                return section_key

    # 2. Substring/keyword match for short lines (≤ 4 words)
    if len(s.split()) <= 4:
        # Core keywords that uniquely identify a section
        for section_key, keywords in SECTION_MAPPING.items():
            for kw in keywords:
                if kw in s:
                    return section_key

    return ""


def _is_section_header(line: str) -> bool:
    """
    Determines if a line is a major section header.
    v3.0: Much more robust detection using normalization.
    """
    s = line.strip()
    if not s:
        return False
    
    # Skip very long lines (headers are typically short)
    if len(s.split()) > 6:
        return False

    # Quick check: if _classify_header returns something, it's a header
    classification = _classify_header(s)
    if classification:
        return True

    # Additional heuristics for harder-to-detect headers:
    
    # A) All-uppercase short line with a known keyword
    s_norm = _normalize_header_text(s)
    if s.isupper() and len(s.split()) <= 4 and len(s) >= 3:
        all_headers = []
        for keywords in SECTION_MAPPING.values():
            all_headers.extend(keywords)
        for h in all_headers:
            if _normalize_header_text(h) in s_norm or s_norm in _normalize_header_text(h):
                return True

    # B) Lines that are JUST a section keyword (very reliable)
    major_keys = []
    for keywords in SECTION_MAPPING.values():
        major_keys.extend([_normalize_header_text(k) for k in keywords])
    
    if s_norm in major_keys:
        return True

    return False


def _get_sections(text: str) -> Dict[str, str]:
    """
    Splits document into logical blocks based on detected headers.
    v3.0: Enhanced with aggressive header detection and fallback regex scanning.
    """
    # Basic normalization of the whole text: collapse multiple spaces but keep newlines
    normalized_text = "\n".join([" ".join(ln.split()) for ln in text.split("\n")])
    lines = normalized_text.split("\n")
    
    sections: Dict[str, List[str]] = {"intro": []}
    current_key = "intro"

    # print(f"DEBUG: Starting section extraction. Total lines: {len(lines)}", flush=True)

    for line in lines:
        clean_line = line.strip()
        if not clean_line:
            continue

        if _is_section_header(clean_line):
            classification = _classify_header(clean_line)
            if classification:
                # print(f"DEBUG: Detected section header: '{clean_line}' -> {classification}", flush=True)
                current_key = classification
                if current_key not in sections:
                    sections[current_key] = []
                continue

        if current_key not in sections:
            sections[current_key] = []
        sections[current_key].append(line)

    final_sections = {k: "\n".join(v) for k, v in sections.items()}
    
    # ---------------------------------------------------------------
    # FALLBACK: Regex-based section scanning if primary detection missed
    # This handles PDFs where headers are inline with content
    # ---------------------------------------------------------------
    
    # Compile a comprehensive regex for all known headers for the fallback
    all_header_patterns = []
    for section_keywords in SECTION_MAPPING.values():
        # Create a regex pattern for each keyword, handling spaced-out letters
        for kw in section_keywords:
            kw_norm = _normalize_header_text(kw)
            spaced_kw = r'\s*'.join(list(kw_norm.upper())) # E.g., E\s*X\s*P\s*E\s*R\s*I\s*E\s*N\s*C\s*E
            all_header_patterns.append(re.escape(kw_norm))
            all_header_patterns.append(spaced_kw)
    
    # Remove duplicates and sort by length (longer patterns first for better matching)
    all_header_patterns = sorted(list(set(all_header_patterns)), key=len, reverse=True)
    next_section_regex = r'\n\s*(?:' + '|'.join(all_header_patterns) + r')\s*[:\-]?\s*(?:\n|$)'

    for section_key, keywords in SECTION_MAPPING.items():
        if section_key == "other": continue # Don't try to extract "other" as a block
        if section_key not in final_sections or not final_sections.get(section_key, "").strip():
            # Create a specific regex for the current section's headers
            current_section_patterns = []
            for kw in keywords:
                kw_norm = _normalize_header_text(kw)
                spaced_kw = r'\s*'.join(list(kw_norm.upper()))
                current_section_patterns.append(re.escape(kw_norm))
                current_section_patterns.append(spaced_kw)
            current_section_patterns = sorted(list(set(current_section_patterns)), key=len, reverse=True)
            
            section_match_regex = r'(?:^|\n)\s*(?:' + '|'.join(current_section_patterns) + r')\s*[:\-]?\s*\n'
            
            match = re.search(section_match_regex, text, re.IGNORECASE | re.MULTILINE)
            if match:
                start = match.end()
                next_section = re.search(next_section_regex, text[start:], re.IGNORECASE)
                end = start + next_section.start() if next_section else len(text)
                content = text[start:end].strip()
                if content:
                    # print(f"DEBUG: FALLBACK found {section_key} section ({len(content)} chars)", flush=True)
                    final_sections[section_key] = content

    # Audit logging
    # for k, v in final_sections.items():
    #     if v.strip():
    #         print(f"DEBUG: Section '{k}' contains {len(v)} characters", flush=True)

    return final_sections


ACTION_VERBS = [
    "built", "developed", "implemented", "created", "designed",
    "performed", "utilized", "applied", "achieved", "deployed",
    "integrated", "engineered", "analysed", "analyzed", "automated",
    "collaborated", "conducted", "configured", "constructed",
    "contributed", "coordinated", "debugged", "delivered", "devised",
    "enhanced", "established", "evaluated", "executed", "explored",
    "extracted", "facilitated", "improved", "initiated", "introduced",
    "leveraged", "maintained", "managed", "migrated", "monitored",
    "optimized", "orchestrated", "organized", "overhauled", "pioneered",
    "presented", "programmed", "proposed", "provisioned", "published",
    "redesigned", "reduced", "refactored", "resolved", "restructured",
    "secured", "spearheaded", "streamlined", "supervised", "tested",
    "trained", "transformed", "troubleshot", "upgraded", "validated",
    "worked", "wrote", "used", "led", "headed", "researched",
    "under", "assisted", "supported", "prepared", "handled",
    "provided", "participated", "gained", "completed", "accompanied",
    "learning", "held", "represented", "membership"
]

LOCATION_KEYWORDS = [
    "india", "tamil nadu", "mathura", "kurukshetra", "rajasthan", "vellore", 
    "mathura", "haryana", "uttar pradesh", "kota", "delhi", "bangalore",
    "mumbai", "pune", "hyderabad", "chennai", "gujarat", "maharashtra",
    "remote", "hybrid", "onsite", "dehradun"
]

def _is_experience_header(line: str) -> bool:
    """
    Checks if a line looks like an experience header (Company, Role, or Date).
    v4.0: Aggressive penalty for lines like 'published a research paper'.
    """
    s = line.strip()
    if not s or len(s) < 3:
        return False

    # Absolute disqualifiers
    BULLET_CHARS = ("•", "-", "*", "▪", "●", "‣", "–", "○", "◦", "→", "►", "·", "‐", "⁃", "∙")
    if s.startswith(BULLET_CHARS):
        return False

    words = s.split()
    if not words:
        return False
        
    s_low = s.lower()
    
    # NEW: Check for common description phrases that masquerade as headers
    if any(phrase in s_low for phrase in ["held from", "research paper", "presented at", "published in", "won first"]):
        return False

    first_word = words[0].lower().rstrip(".,;:")
    if first_word in ACTION_VERBS and len(words) > 3:
        return False

    # Short title-cased lines or lines with dates are good candidates
    score = 0.0
    if re.search(DATE_PATTERN, s, re.IGNORECASE):
        score += 4.0 # Strongest signal
    
    # Small score for 4-digit years
    if re.search(r'\b20\d{2}\b', s):
        score += 1.0
    
    if len(words) <= 10 and s[0].isupper():
        score += 1.5
        if len(words) <= 5:
            score += 1.0
            
    # Suffixes often found in headers
    ROLE_IND = ["intern", "engineer", "developer", "manager", "lead", "analyst", "associate", "trainee", "fellow"]
    COMP_IND = ["limited", "ltd", "inc", "corp", "solutions", "systems", "technologies", "university", "college", "institute", "labs"]
    
    if any(r in s_low for r in ROLE_IND): score += 2.0
    if any(c in s_low for c in COMP_IND): score += 2.0
    
    # Penalty for location lines that don't have role/company keywords
    if any(loc in s_low for loc in LOCATION_KEYWORDS) and not any(k in s_low for k in ROLE_IND + COMP_IND):
        score -= 2.0

    return score >= 3.0 # Raised from 2.5


def _parse_experience_header(header_lines: List[str]) -> Dict[str, str]:
    """
    Analyzes 1-3 lines of header text to extract Company, Role, and Duration.
    v4.0: Better handles location lines (e.g. 'Kota, India').
    """
    ROLE_KEYWORDS = ["intern", "trainee", "engineer", "developer", "manager", "lead", "analyst", "associate", "researcher"]
    COMPANY_KEYWORDS = ["limited", "ltd", "inc", "corp", "solutions", "systems", "technologies", "university", "college", "institute", "labs", "company", "national"]

    res = {"company": "—", "role": "—", "duration": ""}
    
    # Pre-clean: remove dates and identify LOCATION lines
    cleaned_lines = []
    for line in header_lines:
        m = re.search(DATE_PATTERN, line, re.IGNORECASE)
        if m and not res["duration"]:
            res["duration"] = m.group(0)
                        
        cleaned = re.sub(DATE_PATTERN, "", line, flags=re.IGNORECASE)
        cleaned = re.sub(SINGLE_DATE_PATTERN, "", cleaned, flags=re.IGNORECASE).strip(" |,@–—\t:.")
        
        # Check if line is JUST a location
        is_location = any(loc in cleaned.lower() for loc in LOCATION_KEYWORDS) and \
                      not any(k in cleaned.lower() for k in ROLE_KEYWORDS + COMPANY_KEYWORDS)
        
        if cleaned and not is_location:
            cleaned_lines.append(cleaned)

    if not cleaned_lines:
        return res

    # Heuristic for multi-line: first line is often Role, second is Company
    # UNLESS second line has Role keywords
    if len(cleaned_lines) >= 2:
        l1, l2 = cleaned_lines[0], cleaned_lines[1]
        if any(r in l2.lower() for r in ROLE_KEYWORDS) and not any(r in l1.lower() for r in ROLE_KEYWORDS):
            res["role"], res["company"] = l2, l1
        elif any(c in l2.lower() for c in COMPANY_KEYWORDS):
            res["role"], res["company"] = l1, l2
        else:
            res["role"], res["company"] = l1, l2
    else:
        line = cleaned_lines[0]
        parts = re.split(r"\s*[,|@–—]\s*|\s+at\s+", line, flags=re.IGNORECASE)
        if len(parts) >= 2:
            res["role"], res["company"] = parts[0].strip(), parts[1].strip()
        else:
            res["role"] = line
            
    return res


def extract_experience(text: str) -> List[Dict[str, Any]]:
    """
    Advanced experience extraction with multi-line header support.
    Correctly groups Company + Role + Duration + Highlights.
    v3.0: More robust, handles all resume formats.
    """
    sections = _get_sections(text)
    content = sections.get("experience", "")
    if not content.strip():
        # print("[Experience] No experience section found. Trying full-text fallback...", flush=True)
        # Absolute fallback: attempt to find experience-like content in full text
        content = _fallback_experience_extract(text)
        if not content.strip():
            return []

    lines = [ln.strip() for ln in content.split("\n") if ln.strip()]
    results = []
    
    curr = None
    header_buf = []
    highlights = []
    
    for idx, line in enumerate(lines):
        is_header = _is_experience_header(line)
        is_bullet = any(line.startswith(c) for c in ("•", "-", "*", "▪", "●", "‣", "–", "○", "·"))
        
        # Determine if this line looks like description even if not bulleted
        words = line.split()
        first_word = words[0].lower().rstrip(".,;:") if words else ""
        looks_like_desc = (first_word in ACTION_VERBS or len(line) > 60)
        
        # If it's a new header block starting
        if is_header and not is_bullet:
            # If we were collecting highlights, this definitely starts a new experience
            if highlights:
                if curr:
                    curr["highlights"] = [h for h in highlights if len(h) > 5]
                    results.append(curr)
                
                # Reset for new entry
                header_buf = [line]
                highlights = []
                curr = None
            else:
                # Still in a header block potentially
                header_buf.append(line)
        
        elif is_bullet:
            # First bullet triggers the flushing of the header buffer
            if header_buf:
                parsed = _parse_experience_header(header_buf)
                curr = {
                    "company": parsed["company"],
                    "role": parsed["role"],
                    "duration": parsed["duration"],
                    "highlights": []
                }
                header_buf = []
            
            # Add to highlights
            cleaned = re.sub(r"^[•\-*▪●‣–○·\s]+", "", line).strip()
            if cleaned:
                highlights.append(cleaned)
        
        else:
            # This is a non-bullet, non-header line (likely continuation or noise)
            if header_buf:
                if looks_like_desc:
                    # Flush header_buf into curr before processing this line as a highlight
                    parsed = _parse_experience_header(header_buf)
                    curr = {
                        "company": parsed["company"],
                        "role": parsed["role"],
                        "duration": parsed["duration"],
                        "highlights": []
                    }
                    header_buf = []
                    if len(line) > 10:
                        highlights.append(line)
                else:
                    # If we have header lines but this isn't description, it's likely a multi-line title
                    header_buf.append(line)
            elif curr:
                # Add as a highlight (description without bullet)
                if len(line) > 10:
                    highlights.append(line)

    # Final flush
    if header_buf:
        parsed = _parse_experience_header(header_buf)
        curr = {
            "company": parsed["company"],
            "role": parsed["role"],
            "duration": parsed["duration"],
            "highlights": []
        }
    
    if curr:
        curr["highlights"] = [h for h in highlights if len(h) > 5]
        results.append(curr)

    # print(f"[Experience] Extracted {len(results)} experience entries", flush=True)
    return results



def _fallback_experience_extract(text: str) -> str:
    """
    Last-resort fallback to extract experience content when section detection fails.
    Searches for experience-related patterns in the full text.
    """
    # Look for patterns like "Company Name ... Date Range" followed by bullet points
    patterns = [
        # "Research Intern, Company Name ... Date"
        r'(?:Research|Software|Web|Data|ML|AI|Full[\s-]*Stack|Frontend|Backend|Marketing|HR|Business|'
        r'Summer|Winter|Project|Teaching|Graduate|Lab)\s*(?:Intern(?:ship)?|Engineer|Developer|Analyst|'
        r'Assistant|Associate|Trainee|Fellow)\s*[,\|@]\s*(?:[A-Z][\w\s,]+)(?:\s*(?:' + DATE_PATTERN + r'))?',
    ]
    
    found_text = []
    for p in patterns:
        for m in re.finditer(p, text, re.IGNORECASE):
            # Get the match and some context after it (up to next section)
            start = m.start()
            end = min(start + 500, len(text))
            found_text.append(text[start:end])
    
    return "\n".join(found_text)


def _is_project_heading(line: str, next_line: str = "") -> bool:
    """
    Determine whether *line* is a project **heading** (title) rather than a
    description / bullet-point line.

    The algorithm uses a *scoring* approach — the line accumulates positive
    "heading-signal" points and negative "description-signal" points.  Only
    when the score crosses a threshold is the line treated as a new project.

    Design principles
    -----------------
    * Bullet-prefixed lines are NEVER headings.
    * Lines that start with common resume action verbs ("Developed", "Built",
      "Implemented", …) are description text, not headings.
    * Single technology words ("Jinja2", "React") are NOT headings.
    * A pipe separator (|) is a strong heading signal ONLY when the part
      before the pipe is a plausible title (≥ 2 words) and the part after
      contains technology keywords.
    * A GitHub / HTTP link on a standalone line is a heading signal.
    * Long sentence-like lines (many words, ends with period) are
      description, not headings.
    """

    s = line.strip()
    if not s:
        return False

    # ── Absolute disqualifiers ─────────────────────────────────────────
    BULLET_CHARS = ("•", "-", "*", "▪", "●", "‣", "–", "○", "◦", "→", "►",
                    "·", "‐", "⁃", "∙")
    if s.startswith(BULLET_CHARS):
        return False

    s_lower = s.lower()
    words = s.split()
    word_count = len(words)

    # Very short tokens (single word with < 4 chars) — noise, not a heading
    if word_count == 1 and len(s) < 4:
        return False

    # ── Action-verb check (strong description signal) ──────────────────
    ACTION_VERBS = [
        "built", "developed", "implemented", "created", "designed",
        "performed", "utilized", "applied", "achieved", "deployed",
        "integrated", "engineered", "analysed", "analyzed", "automated",
        "collaborated", "conducted", "configured", "constructed",
        "contributed", "coordinated", "debugged", "delivered", "devised",
        "enhanced", "established", "evaluated", "executed", "explored",
        "extracted", "facilitated", "improved", "initiated", "introduced",
        "leveraged", "maintained", "managed", "migrated", "monitored",
        "optimized", "orchestrated", "organized", "overhauled", "pioneered",
        "presented", "programmed", "proposed", "provisioned", "published",
        "redesigned", "reduced", "refactored", "resolved", "restructured",
        "secured", "spearheaded", "streamlined", "supervised", "tested",
        "trained", "transformed", "troubleshot", "upgraded", "validated",
        "worked", "wrote", "used", "led", "headed", "researched",
    ]
    first_word = words[0].lower().rstrip(".,;:") if words else ""
    if first_word in ACTION_VERBS:
        return False

    # Lines that read like sentences: long + end with period
    if word_count >= 10 and s.endswith("."):
        return False

    # Pure tech-keyword-only lines (e.g. "Jinja2", "React", "Python")
    # — a single word that matches a known tech is NOT a heading
    if word_count == 1 and first_word in [t.lower() for t in TECH_KEYWORDS]:
        return False

    # META-label lines (e.g. "Technologies Used:", "Tech Stack:")
    META_LABELS = [
        "technologies", "tech stack", "tools used", "environment",
        "roles", "responsibilities", "description", "summary",
    ]
    if any(s_lower.startswith(m) for m in META_LABELS):
        return False

    # ── Scoring ────────────────────────────────────────────────────────
    score = 0.0

    # (A) Pipe separator with title + tech pattern:
    #     "Project Name | Python, Flask, Bootstrap"
    if "|" in s:
        parts = s.split("|", 1)
        left = parts[0].strip()
        right = parts[1].strip() if len(parts) > 1 else ""
        left_words = left.split()
        right_techs = _extract_techs(right)
        # Left side should be a plausible title (≥ 2 words, title-cased)
        if len(left_words) >= 2 and left[0].isupper() and len(right_techs) >= 1:
            score += 5.0  # very strong signal
        elif len(left_words) >= 1 and left[0].isupper():
            score += 2.0

    # (B) GitHub / HTTP link on a non-bullet line
    if "github.com" in s_lower or "http" in s_lower:
        score += 3.0

    # (C) Short, title-cased, non-sentence line (typical heading pattern)
    #     Very short lines (≤ 6 words) that are title-cased and don't end
    #     with a period are almost certainly headings within a Projects section.
    if word_count <= 10 and s[0].isupper() and not s.endswith("."):
        if word_count <= 6:
            score += 3.0   # very likely a heading
        else:
            score += 1.5

    # (D) Contains date pattern (e.g. "Jan 2024 – Present") — headings
    #     often have dates at the end
    if re.search(DATE_PATTERN, s, re.IGNORECASE):
        score += 1.0

    # (E) The NEXT line is a bullet → current line is likely the heading
    if next_line:
        nl = next_line.strip()
        if nl.startswith(BULLET_CHARS):
            score += 1.5

    # ── Description penalties ──────────────────────────────────────────
    # Long lines are usually description
    if word_count > 15:
        score -= 3.0
    elif word_count > 10:
        score -= 1.5

    # Ends with a period → looks like a sentence
    if s.endswith("."):
        score -= 2.0

    # Has many tech keywords but no pipe → probably a description
    # line that references technologies
    techs_in_line = _extract_techs(s)
    if len(techs_in_line) >= 2 and "|" not in s and word_count > 8:
        score -= 2.0

    # ── Decision ───────────────────────────────────────────────────────
    return score >= 2.5


def extract_projects(text: str) -> List[Dict[str, Any]]:
    """
    Strict project extraction — only from the 'projects' section.
    Does NOT pull content from experience/certifications/achievements.

    A new project starts ONLY when a line is classified as a heading by
    ``_is_project_heading``.  All subsequent lines are grouped into that
    project's description until the next heading is detected.

    This avoids the old bug where bullet points or continuation lines
    containing technology keywords were incorrectly counted as separate
    projects.
    """
    sections = _get_sections(text)
    content = sections.get("projects", "")

    if not content.strip():
        return []

    lines = content.split("\n")
    # Filter out blank lines but keep indices for look-ahead
    non_empty = [(i, ln) for i, ln in enumerate(lines) if ln.strip()]

    results: List[Dict[str, Any]] = []
    curr = None
    buf: List[str] = []

    for idx, (_, line) in enumerate(non_empty):
        s = line.strip()

        # Look-ahead: next non-empty line (for heading heuristic)
        next_line = non_empty[idx + 1][1] if idx + 1 < len(non_empty) else ""

        if _is_project_heading(s, next_line):
            # ── Flush previous project ────────────────────────────────
            if curr is not None:
                curr["description"] = " ".join(buf).strip()
                curr["technologies"] = _extract_techs(
                    str(curr.get("description", "")) + " " + str(curr.get("name", ""))
                )
                if len(str(curr.get("name", ""))) > 2:
                    results.append(curr)

            # ── Start a new project ───────────────────────────────────
            # Clean the title – strip tech list after pipe
            title_text = s.split("|")[0].strip() if "|" in s else s
            techs = _extract_techs(s)
            curr = {
                "name": _clean_title(title_text),
                "technologies": techs,
                "description": "",
                "impact": "",
            }
            buf = []
        elif curr is not None:
            # Append to current project's description buffer
            BULLET_STRIP = " •-*▪●‣–○◦→►·‐⁃∙"
            cleaned = s.lstrip(BULLET_STRIP).strip()
            if cleaned:
                buf.append(cleaned)

    # ── Flush the last project ────────────────────────────────────────
    if curr is not None:
        curr["description"] = " ".join(buf).strip()
        curr["technologies"] = _extract_techs(
            str(curr.get("description", "")) + " " + str(curr.get("name", ""))
        )
        if len(str(curr.get("name", ""))) > 2:
            results.append(curr)

    return [p for p in results if p.get("name")]


def extract_certifications(text: str) -> List[str]:
    """
    Universal Certification Extraction - v9.0 Global Credential.
    Balanced scoring to capture all professional certs (Finance, Health, Tech).
    """
    sections = _get_sections(text)
    content = sections.get("certifications", "")
    lines = [ln.strip() for ln in content.split("\n") if ln.strip()] if content.strip() else []
    if not lines: return []

    # Expanded Trust List: Tech, Finance, Health, Academic
    TRUSTED = [
        "microsoft", "amazon", "google", "aws", "oracle", "cisco", "nielit", "ibm", 
        "goldman", "sachs", "harvard", "stanford", "mit", "unicef", "who", "nptel", 
        "coursera", "udemy", "forage", "hackerrank", "linkedin", "professional"
    ]
    KILL_WORDS = ["principles", "understanding", "real-world", "workflow", "basics", "concepts", "overview"]
    
    candidates = []
    for ln in lines:
        # Remove bullet and clean
        s = re.sub(r'^[•\-\*▪●‣–○◦→►·⁃∙]+\s*', '', ln).strip()
        if not s: continue
        
        s_low = s.lower()
        words = s.split()
        score = 0
        
        # 1. Trusted Vendor/Org Check
        if any(t in s_low for t in TRUSTED):
            score += 6
            
        # 2. Structural Signal: Title Case Density (Strongest signal for human-written titles)
        upper_words = sum(1 for w in words if w and (w[0].isupper() or w[0] == '('))
        if len(words) > 0 and (upper_words / len(words)) >= 0.7:
            score += 5
            
        # 3. Parenthetical Code (e.g. AI-900)
        if re.search(r'\([A-Z0-9-]{3,}\)', s):
            score += 10
            
        # 4. Description Sentinels (Kill fragments like "Azure AI applications")
        # We only kill if it DOESN'T have a code (to be safe)
        if any(k in s_low for k in KILL_WORDS) and not re.search(r'\([A-Z0-9-]{3,}\)', s):
            score -= 20
        
        # Fragment kill: if a line is just "applications" or "and principles"
        if s_low in ["applications", "and principles", "fundamentals", "basics"]:
            score -= 20

        if score >= 5:
            candidates.append(s)

    # Multi-line Joining (e.g. "Microsoft Azure AI" + "Fundamentals (AI-900)")
    joined = []
    i = 0
    while i < len(candidates):
        curr = candidates[i]
        if i + 1 < len(candidates):
            nxt = candidates[i+1]
            # Join if next is a code or a common title suffix
            if re.search(r'^\([A-Z0-9-]{3,}\)', nxt) or nxt.lower().startswith("fundamentals") or nxt.lower().startswith("using"):
                joined.append(f"{curr} {nxt}")
                i += 2
                continue
        joined.append(curr)
        i += 1

    # Final cleanup and Deduplication
    final = []
    for it in joined:
        clean = it.strip(" -–—|:.,;•◦\t").strip()
        # Ensure we don't have overlapping fragments
        is_duplicate = False
        for f in final:
            if clean in f: is_duplicate = True; break
            if f in clean: final.remove(f); break
        if not is_duplicate and len(clean) > 5:
            final.append(clean)

    return final[:12]


def extract_achievements(text: str) -> List[str]:
    """
    Universal Achievement Extraction - v6.0.
    Finds 'Impact Events' throughout the entire document.
    """
    sections = _get_sections(text)
    content = sections.get("achievements", "")
    
    items = []
    # 1. Explicit Section Capture
    if content.strip():
        for ln in content.split("\n"):
            s = re.sub(r'^[•\-\*▪●‣–○◦→►·⁃∙]+\s*', '', ln).strip()
            if len(s) > 10 and len(s) < 300:
                items.append(s)
    
    # 2. Global Impact Scan (Fallback)
    # This finds keywords like 'Ranked', 'Won', 'Awarded' in any bullet point
    impact_verbs = ["won", "ranked", "awarded", "first prize", "1st prize", "scholarship", "medal", "olympiad", "selected for", "represented"]
    all_lines = text.split("\n")
    for ln in all_lines:
        s_low = ln.lower()
        if any(v in s_low for v in impact_verbs) and len(ln.split()) > 3:
            s = re.sub(r'^[•\-\*▪●‣–○◦→►·⁃∙]+\s*', '', ln).strip()
            if s not in items and len(s) < 250:
                items.append(s)

    # Sort priorities
    items.sort(key=lambda x: any(v in x.lower() for v in ["won", "1st", "ranked"]), reverse=True)
    return list(dict.fromkeys(items))[:10]


def extract_education(text: str) -> List[Dict[str, Any]]:
    """
    Universal Education Extraction - v7.0.
    Parses school name, degree, duration and marks from the education section.
    Uses multi-line header buffering to group related lines.
    """
    sections = _get_sections(text)
    content = sections.get("education", "")
    if not content.strip():
        return []

    lines = [ln.strip() for ln in content.split("\n") if ln.strip()]
    
    DEGREE_IND = ["btech", "mtech", "bachelor", "master", "graduation", "secondary", "ssc", "hsc", "10th", "12th", "degree", "diploma", "phd", "b.e", "b.sc", "bca", "mca"]
    INST_IND = ["university", "institute", "college", "school", "academy", "boarding", "vidyalaya", "shiksha", "high school"]
    
    results = []
    header_buf = []
    details_buf = []
    
    def flush():
        if header_buf:
            text_block = " ".join(header_buf)
            duration = ""
            date_match = re.search(DATE_PATTERN, text_block)
            if date_match: duration = date_match.group(0)
            
            # Sub-parse the header block
            school = "—"
            degree = "—"
            combined = "\n".join(header_buf)
            parts = re.split(r'[,|–—\n\t]', combined)
            
            for p in [pt.strip() for pt in parts if pt.strip()]:
                pl = p.lower()
                if any(d in pl for d in DEGREE_IND):
                    degree = p
                elif any(i in pl for i in INST_IND):
                    school = p
            
            if school == "—" and header_buf: school = header_buf[0]
            
            results.append({
                "school": school,
                "degree": degree,
                "duration": duration,
                "details": " | ".join(details_buf)
            })

    for line in lines:
        s_low = line.lower()
        score = 0
        if re.search(DATE_PATTERN, line): score += 4
        if any(d in s_low for d in DEGREE_IND): score += 2
        if any(i in s_low for i in INST_IND): score += 2
        
        is_header = score >= 2
        
        if is_header:
            # If we were collecting details, flush and start new
            if details_buf or (header_buf and score >= 4):
                flush()
                header_buf = [line]
                details_buf = []
            else:
                header_buf.append(line)
        else:
            details_buf.append(line)
            
    flush()
    return results


def analyze_extracurriculars(text: str) -> bool:
    """Detects involvement in sports, leadership, or volunteer work."""
    keywords = [
        "captain", "coordinator", "volunteer", "sports", "football", "cricket",
        "basketball", "athletics", "ngo", "event management", "organized",
        "lead", "member of", "club"
    ]
    text_lower = text.lower()
    count = sum(1 for k in keywords if k in text_lower)
    return count >= 2


def analyze_soft_skills_rating(text: str, soft_skills: List[str]) -> float:
    """Calculates a rating (1-5) based on keywords and extracted skills."""
    base = 1.0 + min(len(soft_skills) * 0.5, 2.0)

    high_value = [
        "leadership", "management", "problem-solving", "critical thinking",
        "negotiation", "collaboration"
    ]
    text_lower = text.lower()

    for word in high_value:
        if word in text_lower:
            base += 0.4

    return min(5.0, round(base, 1))
