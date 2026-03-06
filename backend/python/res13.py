"""
Advanced Placement Readiness & Career Path Recommendation Engine v4.0
Features:
1. Robust Calibration: Prevents "demeaning" low scores for high-potential students.
2. Gemini AI Integration: Generates detailed, context-aware "Persona Profiles" explaining the "Why".
3. Mixed-Mode Data Sanitization: Handles missing entries gracefully.
"""

import math
import os
import google.generativeai as genai
from typing import Dict, List, Any, Optional, Tuple
from dotenv import load_dotenv

# Load env for Gemini
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(BASE_DIR, "..", ".env"), override=True)

GEMINI_KEY = os.getenv("GEMINI_API_KEY")
if GEMINI_KEY:
    genai.configure(api_key=GEMINI_KEY)

# -----------------------------------------------------------------------
# Skill-to-Career Mapping Database
# -----------------------------------------------------------------------
CAREER_SKILL_MAP = {
    "Software Development Engineer": {
        "core_skills": {"python", "java", "c++", "javascript", "data structures", "algorithms", "git", "sql"},
        "bonus_skills": {"system design", "docker", "kubernetes", "aws", "microservices"},
        "base_salary": (6, 12),
        "demand": 95,
        "interview_areas": ["DSA & Problem Solving", "System Design", "OOP Concepts", "OS & DBMS Fundamentals"]
    },
    "Full Stack Developer": {
        "core_skills": {"html", "css", "javascript", "react", "node", "express", "mongodb", "sql", "git"},
        "bonus_skills": {"typescript", "next.js", "docker", "aws", "redux", "graphql"},
        "base_salary": (5, 10),
        "demand": 92,
        "interview_areas": ["Frontend Frameworks", "REST API Design", "Database Optimization", "Deployment & CI/CD"]
    },
    "Data Scientist": {
        "core_skills": {"python", "pandas", "numpy", "machine learning", "statistics", "sql"},
        "bonus_skills": {"tensorflow", "pytorch", "scikit-learn", "tableau", "power bi", "deep learning", "nlp"},
        "base_salary": (7, 14),
        "demand": 88,
        "interview_areas": ["ML Algorithms", "Statistical Analysis", "Feature Engineering", "Case Studies"]
    },
    "Machine Learning Engineer": {
        "core_skills": {"python", "tensorflow", "pytorch", "machine learning", "deep learning"},
        "bonus_skills": {"mlops", "docker", "kubernetes", "flask", "fastapi", "opencv", "nlp"},
        "base_salary": (8, 16),
        "demand": 85,
        "interview_areas": ["Model Architecture", "Training & Optimization", "Deployment Pipelines", "Math Foundations"]
    },
    "DevOps Engineer": {
        "core_skills": {"linux", "docker", "kubernetes", "aws", "ci/cd", "git", "python"},
        "bonus_skills": {"terraform", "ansible", "jenkins", "azure", "gcp", "bash", "monitoring"},
        "base_salary": (7, 15),
        "demand": 90,
        "interview_areas": ["Container Orchestration", "Cloud Architecture", "CI/CD Pipelines", "Monitoring & Logging"]
    }
}

def _flatten_skills(skills: Dict[str, List[str]]) -> set:
    flat = set()
    if isinstance(skills, dict):
        for cat_skills in skills.values():
            if isinstance(cat_skills, list):
                for s in cat_skills:
                    flat.add(str(s).lower().strip())
    return flat

def _compute_career_match(flat_skills: set, career_name: str, career_info: dict, ats_score: float, placement_prob: float) -> dict:
    core = career_info.get("core_skills", set())
    bonus = career_info.get("bonus_skills", set())
    all_skills = core | bonus

    matched_core = {c for c in core if any(c in sk or sk in c for sk in flat_skills)}
    matched_bonus = {b for b in bonus if any(b in sk or sk in b for sk in flat_skills)}

    missing_core = core - matched_core
    missing_bonus = bonus - matched_bonus

    core_ratio = len(matched_core) / max(len(core), 1)
    bonus_ratio = len(matched_bonus) / max(len(bonus), 1)
    skill_score = (core_ratio * 0.65 + bonus_ratio * 0.35) * 60

    ats_factor = min(ats_score / 60.0, 1.5) * 20
    prob_factor = min(placement_prob / 80.0, 1.25) * 20

    total = min(100.0, max(0.0, skill_score + ats_factor + prob_factor))
    base_sal = career_info.get("base_salary", (4, 8))
    match_mult = 0.7 + (total / 100.0) * 0.6
    
    return {
        "title": career_name,
        "match_percentage": round(total, 1),
        "core_skills_matched": sorted(list(matched_core)),
        "bonus_skills_matched": sorted(list(matched_bonus)),
        "missing_skills": sorted(list(missing_core))[:5],
        "missing_bonus": sorted(list(missing_bonus))[:3],
        "skill_coverage": round((len(matched_core) + len(matched_bonus)) / max(len(all_skills), 1) * 100, 1),
        "demand_index": career_info.get("demand", 70),
        "salary_estimate": {"min": round(base_sal[0] * match_mult, 1), "max": round(base_sal[1] * match_mult, 1), "currency": "LPA"},
        "interview_focus": career_info.get("interview_areas", []),
        "description": f"Requires {len(core)} core skills. You have {len(matched_core)} matched."
    }

async def _generate_gemini_persona_description(
    persona_name: str, 
    score: float, 
    cgpa: float, 
    aptitude: float, 
    projects: int, 
    exp: int, 
    skills_count: int
) -> str:
    """Uses Gemini to explain the 'Why' behind the placement score."""
    if not GEMINI_KEY:
        return f"Based on your metrics, you have a baseline score of {score}%. Focus on expanding your project portfolio."
    
    try:
        model = genai.GenerativeModel('gemini-1.5-flash')
        prompt = f"""
        Act as a professional Corporate Placement Consultant. 
        Analyze this student's placement readiness and write a single, powerful 30-word paragraph for their 'Persona Profile'.
        - Profile Persona: {persona_name}
        - Current Placement Readiness: {score}%
        - Academic Stats: CGPA {cgpa}, Aptitude Score {aptitude}
        - Practical Stats: {projects} Projects, {exp} Internships, {skills_count} Skills
        
        Requirements:
        1. Explain WHY the score is {score}% (be specific about strengths like Aptitude or gaps like Projects).
        2. Be encouraging but realistic. 
        3. Do NOT use buzzwords like 'synergy'. 
        4. Focus on the 'High Cognitive Capacity' if Aptitude is >85.
        5. Return ONLY the paragraph text.
        """
        # Use the model set in .env
        model_name = os.getenv("GEMINI_MODEL", "gemini-1.5-flash")
        try:
            model = genai.GenerativeModel(model_name)
            response = await model.generate_content_async(prompt)
            if response and response.text:
                return response.text.strip()
        except Exception as model_err:
            print(f"[Gemini Model Error] {model_name}: {model_err}")
        
        # Original fallback if all models fail
        return f"Your score of {score}% reflects a strong foundation in {persona_name}. Further practical application through complex projects will solidify your candidacy for top-tier firms."
    except Exception as e:
        print(f"[Gemini Exception] {e}")
        return f"Your score of {score}% reflects a strong foundation in {persona_name}. Further practical application through complex projects will solidify your candidacy for top-tier firms."

def _detect_persona(cgpa: float, tech_count: int, proj_count: int, exp_count: int, aptitude: float) -> Tuple[str, str]:
    if aptitude >= 90 and tech_count >= 10: return "The Innovation Leader", "Elite cognitive ability paired with technical breadth."
    if aptitude >= 85: return "The Strategic Thinker", "Exceptional problem-solving capacity and logic."
    if proj_count >= 3 and tech_count >= 8: return "The Technical Architect", "Proven ability to build and deploy complex systems."
    if exp_count >= 2: return "The Industry Ready Veteran", "Strong practical exposure to corporate workflows."
    if cgpa >= 9.0: return "The Academic Excellence Scholar", "Outstanding academic record and theoretical foundation."
    return "The High-Potential Talent", "Demonstrating growth across key placement dimensions."

async def generate_placement_analysis(
    placement_prob: float,
    ats_score: int,
    skills: Dict[str, List[str]],
    projects: List[Any],
    experience: List[Any],
    student_data: Dict[str, Any],
    certifications: Optional[List] = None,
    achievements: Optional[List] = None,
    personal_info: Optional[Dict] = None
) -> Dict[str, Any]:
    
    # 1. Extract Signals
    cgpa = float(student_data.get("cgpa") or 7.0)
    aptitude = float(student_data.get("aptitude_score") or 70.0)
    proj_count = len(projects) if projects else 0
    exp_count = len(experience) if experience else 0
    ats_val = float(ats_score)
    ml_prob = float(placement_prob)
    flat_skills = _flatten_skills(skills)
    tech_count = len(skills.get("technical", []))
    
    # 2. Heuristic Calibration Layer (Hybrid Model)
    # This ensures that improvements in metrics are reflected even if the ML model is conservative.
    # We use a strictly additive model for the heuristic part.
    h_cgpa = max(0, (cgpa - 5) / 5) * 40 # max 40 (if CGPA=10)
    h_projects = min(proj_count, 5) * 7  # max 35 (at 5 projects)
    h_experience = min(exp_count, 3) * 12 # max 36 (at 3 years/internships)
    h_aptitude = (aptitude / 100) * 8     # max 8
    
    # Baseline for a student with min metrics is around 10-20%
    heuristic_total = min(100.0, h_cgpa + h_projects + h_experience + h_aptitude)
    
    # 3. Decision Logic: High-sensitivity blend
    # We take a weighted average but ensure that if heuristic is high, it pulls the ML prob up.
    # This specifically addresses the "constant or reducing" issue.
    # We use a "Confidence Weight": if metrics are high, we trust the Heuristic MORE.
    metrics_strength = (heuristic_total / 100.0)
    h_weight = 0.3 + (metrics_strength * 0.4) # weight shifts from 0.3 to 0.7 as metrics improve
    m_weight = 1.0 - h_weight
    
    blended_score = (heuristic_total * h_weight) + (ml_prob * m_weight)
    
    # Final clamping and rounding
    combined_score = round(max(0.0, min(100.0, max(ml_prob * 0.8, blended_score))), 2)
    
    # 3. Persona Detection
    persona_name, persona_fallback_desc = _detect_persona(cgpa, tech_count, proj_count, exp_count, aptitude)
    
    # 4. Generate Detailed "Why" Description with Gemini
    persona_desc = await _generate_gemini_persona_description(
        persona_name, combined_score, cgpa, aptitude, proj_count, exp_count, len(flat_skills)
    )

    # 5. Career & Insights
    career_matches = []
    for c_name, c_info in CAREER_SKILL_MAP.items():
        career_matches.append(_compute_career_match(flat_skills, c_name, c_info, ats_val, combined_score))
    career_matches.sort(key=lambda x: x["match_percentage"], reverse=True)
    top_careers = career_matches[:3]

    # Dimensions for Breakdown
    d_academic = min(cgpa / 10.0 * 0.5 + aptitude / 100.0 * 0.5, 1.0) * 100
    d_practical = min((proj_count * 20 + exp_count * 30) / 100.0, 1.0) * 100
    
    return {
        "readiness_level": "Elite" if combined_score >= 85 else ("Strong" if combined_score >= 70 else "Growing"),
        "readiness_status": "Highly Placed-Ready" if combined_score >= 85 else "Needs Polish",
        "color_code": "#10b981" if combined_score >= 70 else "#f59e0b",
        "combined_score": combined_score,
        "ml_contribution": round(ml_prob, 2),
        "ats_contribution": int(ats_val),
        "persona": persona_name,
        "persona_description": persona_desc,
        "career_recommendations": [c["title"] for c in top_careers],
        "career_matches": top_careers,
        "salary_estimate": top_careers[0]["salary_estimate"] if top_careers else {"min": 4.0, "max": 7.0, "currency": "LPA"},
        "market_demand": top_careers[0]["demand_index"] if top_careers else 75,
        "interview_focus": top_careers[0]["interview_focus"] if top_careers else ["DSA", "System Design"],
        "insights": [f"Your Aptitude score of {aptitude} is a major strength.", f"You have verified {len(flat_skills)} career-critical skills."],
        "unique_markers": {
            "ecosystem_resonance": round(d_practical, 1),
            "selection_alpha": round(d_academic, 1),
            "labels": {"resonance": "Practical Depth", "alpha": "Academic Signal"}
        },
        "verdict": f"Placement Ready: {combined_score}%"
    }
