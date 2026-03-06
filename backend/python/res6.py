"""
Core ATS scoring engine v3.0.
Generates specific, informative strengths and weaknesses.
Each category capped at 20 points, total = sum(breakdown).
"""

import re
from typing import List, Dict, Any, Tuple

# pylint: disable=import-error
try:
    import res1
except ImportError:
    from . import res1

def calculate_ats_score(
    resume_text: str, 
    skills_found: Dict[str, List[str]], 
    projects_found: List[Dict[str, Any]] | None = None,
    experience_found: List[Dict[str, Any]] | None = None,
    certs_found: List[str] | None = None,
    achievements_found: List[str] | None = None
) -> Tuple[int, Dict[str, int], List[str], List[str]]:
    """
    Calculates ATS score (0-100) using exactly 5 categories (20 pts each).
    1. Formatting
    2. Keywords 
    3. Experience
    4. Skills Match
    5. Education & Projects
    """
    
    breakdown = {
        "formatting": 0,
        "keywords": 0,
        "experience": 0,
        "skills_match": 0,
        "education": 0
    }
    strengths: List[str] = []
    weaknesses: List[str] = []

    if not resume_text:
        return 0, breakdown, [], ["Empty resume — no content to analyze"]

    normalized = resume_text.lower()
    words = normalized.split()
    word_count = len(words)

    # ---------------------------------------------------------
    # 1. FORMATTING & STRUCTURE (20)
    # ---------------------------------------------------------
    sections = res1.detect_sections(resume_text)
    section_count = sum(1 for present in sections.values() if present) if isinstance(sections, dict) else 0
    
    f_score = min(section_count * 3, 15)
    if section_count >= 6:
        strengths.append(f"Highly comprehensive structure with {section_count} professional sections")
    elif section_count >= 4:
        strengths.append(f"Standard professional layout with {section_count} clear sections")
    else:
        missing = [s for s, p in sections.items() if not p] if isinstance(sections, dict) else []
        if missing:
            weaknesses.append(f"Missing standard sections: {', '.join(missing[:3])}")

    # Contact & Social Presence
    has_email = "@" in normalized
    has_phone = any(char.isdigit() for char in normalized) and len([c for c in normalized if c.isdigit()]) >= 10
    has_linkedin = "linkedin.com" in normalized
    has_github = "github.com" in normalized
    
    if has_email and has_phone:
        strengths.append("Clear and accessible contact information")
        f_score += 2
    else:
        weaknesses.append("Contact details (Email/Phone) are missing or hard to find")

    if has_linkedin:
        strengths.append("Professional online presence via LinkedIn integration")
        f_score += 2
    if has_github:
        strengths.append("Technical portfolio visibility via GitHub link")
        f_score += 2

    if 400 <= word_count <= 950:
        f_score += 4
        strengths.append(f"Optimal content density ({word_count} words) for a single-page profile")
    elif word_count < 250:
        weaknesses.append(f"Insufficient content ({word_count} words) — expand on your projects and roles")
    elif word_count > 1200:
        weaknesses.append(f"Excessive word count ({word_count}) — consider condensing into a more concise format")
    else:
        f_score += 2

    breakdown["formatting"] = min(f_score, 20)

    # ---------------------------------------------------------
    # 2. KEYWORDS & DENSITY (20)
    # ---------------------------------------------------------
    tech_skills_list = skills_found.get("technical", []) + skills_found.get("languages", [])
    tech_count = len(tech_skills_list)
    tool_count = len(skills_found.get("tools", []))
    soft_count = len(skills_found.get("soft", []))
    
    # Calculate keyword score based on density and variety
    k_score = min((tech_count * 2.0) + (tool_count * 1.5) + (soft_count * 1.0), 20)
    breakdown["keywords"] = int(k_score)
    
    if tech_count >= 10:
        strengths.append(f"Advanced technical stack with {tech_count} specialized keywords")
    elif tech_count >= 5:
        strengths.append(f"Solid technical skills foundation ({tech_count} keywords)")
    elif tech_count < 3:
        weaknesses.append("Weak technical keyword signal — explicit mention of technologies is required")

    if soft_count >= 4:
        strengths.append("High interpersonal 'Power Skills' visibility")
    elif soft_count == 0:
        weaknesses.append("Zero soft skills detected — add teamwork and communication skills")

    # ---------------------------------------------------------
    # 3. EXPERIENCE & IMPACT (20)
    # ---------------------------------------------------------
    action_verbs = [
        "developed", "built", "managed", "led", "optimized", "implemented",
        "designed", "created", "orchestrated", "streamlined", "accelerated",
        "deployed", "automated", "architected", "integrated", "maintained",
        "analyzed", "improved", "reduced", "increased", "launched"
    ]
    v_count = sum(1 for v in action_verbs if v in normalized)
    v_score = min(v_count * 1.5, 6)
    
    exp_count = len(experience_found) if experience_found else 0
    ach_count = len(achievements_found) if achievements_found else 0
    cert_count = len(certs_found) if certs_found else 0
    
    e_score = min(exp_count * 5, 10) # 2 internships = 10 pts
    a_score = min(ach_count * 2, 4)  
    
    breakdown["experience"] = min(int(v_score + e_score + a_score), 20)

    if exp_count >= 2:
        strengths.append(f"Substantial industry exposure with {exp_count} distinct roles/internships")
    elif exp_count == 1:
        strengths.append("Practical experience via professional internship")
    else:
        weaknesses.append("No industry experience detected — focus on upskilling via internships")

    if v_count >= 8:
        strengths.append("Result-oriented language used throughout experience descriptions")
    elif v_count < 3:
        weaknesses.append("Passive language detected — use more action verbs (e.g., 'Optimized', 'Built')")

    if any(char.isdigit() and normalized[i-1:i+2].find('%') != -1 or 'unit' in normalized or 'user' in normalized for i, char in enumerate(normalized)):
        strengths.append("Strong use of quantitative metrics to demonstrate impact")
    else:
        weaknesses.append("Lack of quantifiable results — use numbers and percentages to show impact")

    # ---------------------------------------------------------
    # 4. SKILLS MATCH & SPECIALIZATION (20) - (The old Experience Relevance logic moved here)
    # ---------------------------------------------------------
    advanced_tech = [
        "docker", "kubernetes", "aws", "cloud", "machine learning", "ai",
        "react", "microservices", "deep learning", "tensorflow", "pytorch",
        "graphql", "redis", "ci/cd", "devops", "cloud native", "serverless"
    ]
    adv_count = sum(1 for t in advanced_tech if t in normalized)
    adv_bonus = min(adv_count * 3, 12)
    
    c_score_bonus = min(cert_count * 4, 8) 
    
    breakdown["skills_match"] = min(int(adv_bonus + c_score_bonus), 20)

    if adv_count >= 4:
        strengths.append(f"High-demand specialization in {adv_count} modern tech domains")
    elif adv_count < 1:
        weaknesses.append("Missing modern technical stack (Cloud, DevOps, or Frameworks)")
        
    if cert_count >= 2:
        strengths.append(f"Validated expertise via {cert_count} professional certifications")

    # ---------------------------------------------------------
    # 5. EDUCATION & PROJECT DEPTH (20)
    # ---------------------------------------------------------
    edu_kw = ["bachelor", "master", "degree", "university", "college", "b.tech", "m.tech", "b.e", "b.sc", "bca", "mca"]
    has_edu = 10 if any(k in normalized for k in edu_kw) else 0
    
    proj_count = len(projects_found) if projects_found else 0
    p_score = min(proj_count * 4, 10) 
    
    breakdown["education"] = min(int(has_edu + p_score), 20)

    if has_edu:
        strengths.append("Educational credentials properly formatted and verifiable")
    else:
        weaknesses.append("Academic foundation section is missing or poorly defined")

    if proj_count >= 3:
        strengths.append(f"Robust project showcase with {proj_count} significant implementations")
    elif proj_count >= 1:
        strengths.append(f"Hands-on technical implementation via {proj_count} project(s)")
    else:
        weaknesses.append("Missing project portfolio — add technical builds to prove your skills")

    # Final Total
    total = sum(breakdown.values())
    total = min(float(total), 100.0)

    # Final cleanup: Deduplicate, sort by relevance, and cap
    strengths = list(dict.fromkeys(strengths))
    weaknesses = list(dict.fromkeys(weaknesses))

    return int(total), breakdown, strengths[:12], weaknesses[:8]
