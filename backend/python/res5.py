"""
Enhanced skill extraction engine v3.0 using regex matching.
Maps all SKILL_DB categories into frontend-friendly groups.
"""

import re
from typing import Dict, List, Any

SKILL_DB: Any = {}
try:
    from .res4 import SKILL_DB  # type: ignore
except (ImportError, ValueError):
    try:
        from res4 import SKILL_DB  # type: ignore
    except ImportError:
        pass

# Map SKILL_DB categories → frontend display groups
CATEGORY_MAP = {
    "Programming Languages": "languages",
    "Web Development": "technical",
    "Databases": "tools",
    "Data Science & ML": "technical",
    "DevOps & Cloud": "tools",
    "Mobile Development": "technical",
    "Cybersecurity": "tools",
    "Design & UI/UX": "tools",
    "Project Management & Methodologies": "tools",
    "Testing & QA": "tools",
    "Soft Skills": "soft",
}


def extract_skills(text: str) -> Dict[str, List[str]]:
    """
    Scans resume text for keywords defined in SKILL_DB and groups them by category.
    Returns {technical: [], soft: [], tools: [], languages: []}
    """
    if not text:
        return {"technical": [], "soft": [], "tools": [], "languages": []}

    # Normalize text for matching
    normalized_text = text.lower()
    # Keep #, +, /, . for skills like c#, c++, ci/cd, node.js
    normalized_text = re.sub(r'[^a-z0-9\s#\+\/\.\-]', ' ', normalized_text)
    # Collapse whitespace
    normalized_text = re.sub(r'\s+', ' ', normalized_text)

    found: Dict[str, List[str]] = {
        "technical": [],
        "soft": [],
        "tools": [],
        "languages": [],
    }

    skill_db: Any = SKILL_DB
    if not isinstance(skill_db, dict):
        skill_db = {}

    seen: set = set()  # Track already-found skills to avoid duplicates

    for category, skills in skill_db.items():
        if not isinstance(skills, dict):
            continue

        target_group = CATEGORY_MAP.get(category, "tools")

        for skill, _priority in skills.items():
            skill_lower = skill.lower()
            if skill_lower in seen:
                continue

            # Build regex pattern for word boundary matching
            escaped = re.escape(skill_lower)
            # For very short skills (1-2 chars like 'c', 'r'), require strict boundaries
            if len(skill_lower) <= 2:
                pattern = r'(?<![a-z])' + escaped + r'(?![a-z#\+])'
            else:
                pattern = r'\b' + escaped + r'\b'

            if re.search(pattern, normalized_text):
                seen.add(skill_lower)

                # Format display name
                display = skill
                if skill_lower in ["c#", "c++"]:
                    display = skill.upper()
                elif len(skill_lower) <= 3:
                    display = skill.upper()
                elif "/" in skill or "." in skill:
                    display = skill  # Keep original case for CI/CD, Node.js etc
                else:
                    display = skill.capitalize()
                    # Title case for multi-word skills
                    if " " in skill:
                        display = skill.title()

                found[target_group].append(display)

    # Deduplicate and sort each group
    for key in found:
        found[key] = sorted(list(set(found[key])))

    return found
