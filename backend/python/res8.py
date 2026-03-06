"""
Enhanced ATS advice engine.
Generates detailed, actionable, categorized improvement tips based on
ATS metrics, skill gaps, strengths, weaknesses, and resume structure.
"""

from typing import List, Dict, Any

def get_ats_advice(
    score: int,
    strengths: List[str],
    weaknesses: List[str],
    gaps: Dict[str, Any],
    breakdown: Dict[str, int] = {},
) -> List[Dict[str, Any]]:
    """
    Consolidates analysis into prioritized actionable tips.
    Ensures 1:1 mapping between identified weaknesses and specific fix tips.
    """
    all_tips: List[Dict[str, Any]] = []
    
    # 1. CRITICAL WEAKNESS FIXES (High Priority)
    for w in weaknesses:
        w_low = w.lower()
        if "missing standard sections" in w_low or "missing resume sections" in w_low:
            all_tips.append({
                "title": f"Structural Fix: {w}",
                "description": "ATS systems parse resumes based on standard headers. Use clear sections like 'EXPERIENCE' and 'TECHNICAL PROJECTS' in bold so the parser can identify your data vectors.",
                "priority": "High", "category": "formatting", "icon": "📏"
            })
        elif "short" in w_low or "insufficient content" in w_low:
            all_tips.append({
                "title": "Boost Resume Signal",
                "description": "Your resume word count is very low. Expand on your technical projects and roles by adding 3-4 bullet points each highlighting specific challenges, actions taken, and results achieved.",
                "priority": "High", "category": "structure", "icon": "📏"
            })
        elif "contact details" in w_low:
            all_tips.append({
                "title": "Contact Accessibility",
                "description": "Ensure your Email and Phone number are in the header. Missing contact info is an immediate rejection in automated screening.",
                "priority": "High", "category": "formatting", "icon": "📱"
            })
        elif "industry experience" in w_low or "work experience" in w_low:
            all_tips.append({
                "title": "Practical Experience Boost",
                "description": "If you lack corporate experience, highlight open-source contributions, freelance work, or significant academic internships to demonstrate professional rigor.",
                "priority": "High", "category": "experience", "icon": "💼"
            })
        elif "project portfolio" in w_low or "missing projects" in w_low:
            all_tips.append({
                "title": "Showcase Technical Builds",
                "description": "Add 2-3 significant projects with a 'Tech Stack' line for each. This helps the ATS associate specific skills with practical implementation.",
                "priority": "High", "category": "projects", "icon": "🚀"
            })
        elif "modern technical stack" in w_low or "missing core" in w_low:
            all_tips.append({
                "title": "Modernize Your Stack",
                "description": "Your profile lacks trending technologies (Cloud, DevOps, or Frameworks). Start a project using Docker, AWS, or React to add these high-value keywords.",
                "priority": "High", "category": "skills", "icon": "⚡"
            })
        elif "action verb" in w_low or "passive language" in w_low:
            all_tips.append({
                "title": "Use Result-Oriented Verbs",
                "description": "Replace generic words with power verbs like 'Engineered', 'Orchestrated', 'Optimized', or 'Automated'. These are heavily weighted by screening algorithms.",
                "priority": "Medium", "category": "keywords", "icon": "💪"
            })
        elif "quantifiable results" in w_low or "measurable achievements" in w_low:
            all_tips.append({
                "title": "Data-Driven Impact",
                "description": "Add metrics like 'Reduced latency by 20%' or 'Managed 1000+ data points'. Quantitative data makes your achievements verifiable and impressive.",
                "priority": "Medium", "category": "content", "icon": "📊"
            })
        elif "version control" in w_low:
            all_tips.append({
                "title": "Learn Git/GitHub",
                "description": "Version control is an industry standard. Add a 'Tools' section mentioning Git to show you can work in professional development teams.",
                "priority": "Medium", "category": "skills", "icon": "🌿"
            })

    # 2. SKILL GAP ANALYSIS
    missing_high = gaps.get("missing_high", [])
    if missing_high and breakdown.get("skills_match", 0) < 18:
        sample = ", ".join(list(missing_high)[:3])
        all_tips.append({
            "title": f"Bridge the Skill Gap: {sample}",
            "description": f"Recruiters in your detected track look for these skills. Incorporating {sample} into your next project will significantly boost your match score.",
            "priority": "High", "category": "skills", "icon": "🎯"
        })

    # 3. SCORE-BASED TIERS
    if score >= 85:
        all_tips.append({
            "title": "Elite Profile Status",
            "description": "Your resume is highly optimized. Focus now on interview-specific technical prep and system design concepts.",
            "priority": "Low", "category": "general", "icon": "🏆"
        })
    elif score < 55:
        all_tips.append({
            "title": "Template Re-Evaluation",
            "description": "Your score indicates potential parsing issues. Use a standard single-column format and avoid tables/images to ensure 100% parsing accuracy.",
            "priority": "High", "category": "general", "icon": "⚠️"
        })

    # 4. STRENGTH REINFORCEMENT
    for s in strengths:
        s_low = s.lower()
        if "online presence" in s_low or "portfolio" in s_low:
            all_tips.append({
                "title": "Digital Footprint Optimized",
                "description": "Your LinkedIn/GitHub integration is a major plus. Keep your repositories updated with clean README files and demo links.",
                "priority": "Low", "category": "strengths", "icon": "🌐"
            })
        elif "alignment" in s_low or "density" in s_low:
            all_tips.append({
                "title": "Expert Keyword Targeting",
                "description": "Your technical keyword density is excellent, helping you pass through initial search filters effectively.",
                "priority": "Low", "category": "strengths", "icon": "⭐"
            })
        elif "industry exposure" in s_low or "internship" in s_low:
            all_tips.append({
                "title": "High Professional Readiness",
                "description": "Your practical experience gives you a competitive edge. Be ready to explain the 'Why' behind technical decisions in these roles.",
                "priority": "Low", "category": "strengths", "icon": "✅"
            })

    # Deduplicate and sort
    seen = set()
    unique = []
    priority_map = {"High": 0, "Medium": 1, "Low": 2}
    
    all_tips.sort(key=lambda x: priority_map.get(x.get("priority", "Medium"), 1))
    
    for t in all_tips:
        if t["title"] not in seen:
            seen.add(t["title"])
            unique.append(t)
            
    return unique[:10]

def get_simple_advice(score: int, strengths: List[str], weaknesses: List[str], gaps: Dict[str, Any]) -> List[str]:
    """Backward-compatible function."""
    tips = get_ats_advice(score, strengths, weaknesses, gaps)
    return [f"{t.get('icon', '💡')} {t['title']}: {t['description']}" for t in tips]
