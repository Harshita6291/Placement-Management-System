"""
Skill gap analysis v3.0: Intelligent analysis that provides meaningful
strengths, weaknesses, and actionable recommendations based on resume content.
Coverage is calculated against RELEVANT skills (not the entire 250+ skill DB).
"""

from typing import Dict, List, Any, Set

SKILL_DB: Any = {}
try:
    from .res4 import SKILL_DB  # type: ignore
except (ImportError, ValueError):
    try:
        from res4 import SKILL_DB  # type: ignore
    except ImportError:
        pass


# Define skill "tracks" — groups of related skills students typically need together
SKILL_TRACKS = {
    "Full Stack Web Dev": {
        "core": ["javascript", "html", "css", "react", "node", "express", "mongodb", "sql", "git"],
        "bonus": ["typescript", "nextjs", "redux", "docker", "rest api", "tailwind", "postgresql"],
    },
    "Data Science & ML": {
        "core": ["python", "pandas", "numpy", "machine learning", "data analysis", "sql", "matplotlib"],
        "bonus": ["scikit-learn", "tensorflow", "pytorch", "deep learning", "nlp", "tableau", "power bi"],
    },
    "Backend Engineering": {
        "core": ["python", "java", "sql", "git", "rest api", "docker", "linux"],
        "bonus": ["postgresql", "mongodb", "redis", "kubernetes", "aws", "microservices", "ci/cd"],
    },
    "Mobile Development": {
        "core": ["java", "kotlin", "flutter", "react native", "git"],
        "bonus": ["android", "ios", "swift", "firebase", "rest api"],
    },
    "DevOps & Cloud": {
        "core": ["linux", "docker", "git", "aws", "ci/cd", "python", "bash"],
        "bonus": ["kubernetes", "terraform", "jenkins", "ansible", "prometheus", "grafana"],
    },
    "AI / Deep Learning": {
        "core": ["python", "tensorflow", "pytorch", "deep learning", "machine learning", "numpy"],
        "bonus": ["opencv", "nlp", "computer vision", "cnn", "rnn", "transformers", "keras"],
    },
}


def _detect_student_track(found_set: set) -> str:
    """Detect which career track the student's skills best match."""
    best_track = "Full Stack Web Dev"
    best_score = 0

    for track_name, track_skills in SKILL_TRACKS.items():
        score = 0
        for s in track_skills["core"]:
            if s in found_set:
                score += 3
        for s in track_skills["bonus"]:
            if s in found_set:
                score += 1
        if score > best_score:
            best_score = score
            best_track = track_name

    return best_track


def _generate_strengths(found_set: set, skills_by_category: dict, track: str) -> List[str]:
    """Generate specific, meaningful strengths based on actual skill profile."""
    strengths = []

    # Count skills per category
    lang_count = len(skills_by_category.get("Programming Languages", []))
    web_count = len(skills_by_category.get("Web Development", []))
    db_count = len(skills_by_category.get("Databases", []))
    ds_count = len(skills_by_category.get("Data Science & ML", []))
    devops_count = len(skills_by_category.get("DevOps & Cloud", []))
    mobile_count = len(skills_by_category.get("Mobile Development", []))
    soft_count = len(skills_by_category.get("Soft Skills", []))
    total = len(found_set)

    # Language diversity
    if lang_count >= 4:
        langs = ", ".join(skills_by_category["Programming Languages"][:4])
        strengths.append(f"Strong polyglot programmer with {lang_count} languages ({langs})")
    elif lang_count >= 2:
        langs = ", ".join(skills_by_category["Programming Languages"][:3])
        strengths.append(f"Solid programming foundation in {langs}")

    # Web development
    if web_count >= 5:
        strengths.append(f"Comprehensive full-stack web development skills ({web_count} technologies)")
    elif web_count >= 3:
        strengths.append("Good web development fundamentals")

    # Frontend specific
    frontend = {"react", "angular", "vue", "nextjs", "next.js", "react.js", "vue.js", "svelte"}
    found_frontend = found_set & frontend
    if len(found_frontend) >= 2:
        strengths.append(f"Modern frontend expertise ({', '.join(found_frontend).title()})")
    elif found_frontend:
        strengths.append(f"Frontend proficiency with {list(found_frontend)[0].title()}")

    # Backend
    backend = {"node", "express", "django", "flask", "spring", "spring boot", "fastapi", "node.js", "express.js"}
    found_backend = found_set & backend
    if found_backend:
        strengths.append(f"Backend development experience ({', '.join(list(found_backend)[:3]).title()})")

    # Database skills
    if db_count >= 3:
        strengths.append(f"Strong database knowledge across {db_count} systems (SQL + NoSQL)")
    elif db_count >= 1:
        dbs = ", ".join(skills_by_category["Databases"][:2])
        strengths.append(f"Database experience with {dbs}")

    # Data Science
    if ds_count >= 5:
        strengths.append(f"Advanced data science & ML toolkit ({ds_count} tools/frameworks)")
    elif ds_count >= 3:
        strengths.append("Growing data science and analytics capability")

    # DevOps
    if devops_count >= 4:
        strengths.append(f"Strong DevOps & cloud deployment skills ({devops_count} tools)")
    elif devops_count >= 2:
        tools = ", ".join(skills_by_category["DevOps & Cloud"][:3])
        strengths.append(f"Version control & deployment awareness ({tools})")

    # Soft skills
    if soft_count >= 4:
        strengths.append(f"Excellent soft skills profile ({soft_count} competencies)")
    elif soft_count >= 2:
        strengths.append("Good interpersonal and professional skills")

    # Track-specific
    if track in SKILL_TRACKS:
        track_core = SKILL_TRACKS[track]["core"]
        matched = sum(1 for s in track_core if s in found_set)
        if matched >= len(track_core) * 0.7:
            strengths.append(f"Strong alignment with {track} career path")

    # Overall diversity
    if total >= 25:
        strengths.append(f"Highly versatile engineer with a sprawling tech stack ({total} identified skills)")
    elif total >= 15:
        strengths.append(f"Well-rounded professional profile with {total} distinct competencies")
    elif total >= 8:
        strengths.append("Emerging technical profile with good foundational coverage")

    # Cloud & DevOps Specifics
    cloud = {"aws", "azure", "gcp", "cloud computing", "serverless"}
    found_cloud = found_set & cloud
    if found_cloud:
        strengths.append(f"Cloud-native awareness ({', '.join(list(found_cloud)[:2]).title()})")

    container = {"docker", "kubernetes", "podman", "containerization"}
    if found_set & container:
        strengths.append("Modern infrastructure knowledge (Containerization/Orchestration)")

    vcs = {"git", "github", "gitlab", "bitbucket"}
    if found_set & vcs:
        strengths.append("Collaborative development proficiency (Version Control)")

    return strengths[:12]  # Cap at 12 strengths for more detail


def _generate_weaknesses(found_set: set, skills_by_category: dict, track: str) -> List[str]:
    """Generate specific, meaningful weaknesses based on gaps relative to track."""
    weaknesses = []

    lang_count = len(skills_by_category.get("Programming Languages", []))
    db_count = len(skills_by_category.get("Databases", []))
    soft_count = len(skills_by_category.get("Soft Skills", []))
    test_count = len(skills_by_category.get("Testing & QA", []))
    total = len(found_set)

    # Track-specific gaps
    if track in SKILL_TRACKS:
        track_core = SKILL_TRACKS[track]["core"]
        missing_core = [s for s in track_core if s not in found_set]
        if missing_core:
            missing_str = ", ".join(missing_core[:3]).title()
            weaknesses.append(f"Missing foundational {track} skills: {missing_str}")

    # General gaps
    if db_count == 0:
        weaknesses.append("Missing database layer expertise — learn SQL, PostgreSQL or MongoDB")
    
    cloud = {"aws", "azure", "gcp", "cloud computing", "serverless"}
    if not found_set & cloud:
        weaknesses.append("No cloud platform exposure (AWS/Azure/GCP) — critical for modern roles")

    if "git" not in found_set and "github" not in found_set:
        weaknesses.append("No Version Control (Git) detected — essential for professional collaboration")

    if test_count == 0:
        weaknesses.append("Lack of Quality Assurance skills — learn Jest, Selenium, or PyTest")

    if soft_count < 3:
        weaknesses.append("Limited soft skill signal — add leadership, mentorship or agile keywords")

    if lang_count < 2:
        weaknesses.append("Single-language dependency — learn a secondary language to increase versatility")

    if total < 10:
        weaknesses.append("Minimal technical footprint — expand your skill set to reach the competitive threshold")

    # Don't overwhelm with too many weaknesses
    return weaknesses[:8]


def skill_gap_analysis(
    extracted_skills: Dict[str, List[str]],
    skill_db: Dict[str, Dict[str, str]] | None = None,
) -> Dict[str, Any]:
    """
    Compares *extracted_skills* against *skill_db* and returns a comprehensive gap report
    with meaningful coverage calculation, strengths, weaknesses, and track-aware recommendations.
    """
    db: Dict[str, Any] = {}
    if isinstance(skill_db, dict):
        db = dict(skill_db)
    elif isinstance(SKILL_DB, dict):
        db = dict(SKILL_DB)

    # Build found set (lowercase) and categorized map
    found_set: set = set()
    skills_by_category: Dict[str, List[str]] = {}

    for skill_list in extracted_skills.values():
        if isinstance(skill_list, list):
            for skill in skill_list:
                found_set.add(str(skill).lower())

    # Categorize found skills back into SKILL_DB categories
    for category_name, category_skills in db.items():
        if not isinstance(category_skills, dict):
            continue
        matched = []
        for skill_name in category_skills:
            if skill_name.lower() in found_set:
                matched.append(skill_name.title())
        if matched:
            skills_by_category[category_name] = matched

    # Detect best matching career track
    track = _detect_student_track(found_set)

    # Calculate coverage relative to the detected track (not ALL skills)
    if track in SKILL_TRACKS:
        track_all = SKILL_TRACKS[track]["core"] + SKILL_TRACKS[track]["bonus"]
        track_found = sum(1 for s in track_all if s in found_set)
        coverage = round((track_found / len(track_all)) * 100, 1) if track_all else 0
    else:
        # Fallback: coverage against high-priority skills only
        h_total = 0
        h_found = 0
        for category_map in db.values():
            if isinstance(category_map, dict):
                for skill_name, priority_val in category_map.items():
                    if str(priority_val) == "High":
                        h_total += 1
                        if skill_name.lower() in found_set:
                            h_found += 1
        coverage = round((h_found / h_total) * 100, 1) if h_total > 0 else 0

    # Determine missing skills for the track
    missing_high: List[str] = []
    missing_medium: List[str] = []

    if track in SKILL_TRACKS:
        for s in SKILL_TRACKS[track]["core"]:
            if s not in found_set:
                missing_high.append(s.title())
        for s in SKILL_TRACKS[track]["bonus"]:
            if s not in found_set:
                missing_medium.append(s.title())
    else:
        # Fallback
        for category_map in db.values():
            if isinstance(category_map, dict):
                for skill_name, priority_val in category_map.items():
                    p_str = str(priority_val)
                    if skill_name.lower() not in found_set:
                        if p_str == "High":
                            missing_high.append(str(skill_name).title())
                        elif p_str == "Medium":
                            missing_medium.append(str(skill_name).title())

    missing_high = sorted(list(set(missing_high)))
    missing_medium = sorted(list(set(missing_medium)))

    # Generate strengths and weaknesses
    strengths = _generate_strengths(found_set, skills_by_category, track)
    weaknesses = _generate_weaknesses(found_set, skills_by_category, track)

    total_skills = len(found_set)
    is_top_performer = coverage >= 75 or total_skills >= 22

    # Detailed core metrics for the track
    track_core_found = 0
    track_core_total = 0
    if track in SKILL_TRACKS:
        track_core = SKILL_TRACKS[track]["core"]
        track_core_total = len(track_core)
        track_core_found = sum(1 for s in track_core if s in found_set)

    # Build recommendation message
    if is_top_performer:
        recommendation = (
            f"Exceptional Profile! Your technical repertoire is perfectly optimized for the {track} track. "
            f"With {total_skills} validated skills and {coverage}% coverage, you're in the elite tier. "
            f"Focus on deep architectural patterns and mentorship to further elevate your professional 'Alpha'."
        )
    elif coverage >= 50:
        top_missing = ", ".join(missing_high[:3]) if missing_high else "niche specializations"
        recommendation = (
            f"Strong potential in the {track} domain. You've cleared the foundational hurdle with {coverage}% coverage. "
            f"To reach the next level, master: {top_missing}. Integrating these into your next project will bridge the gap to high-tier roles."
        )
    elif coverage >= 25:
        top_missing = ", ".join(missing_high[:4]) if missing_high else "industry standard tools"
        recommendation = (
            f"Building a solid base for a {track} career. You have {coverage}% of the required stack. "
            f"Critical gaps identified: {top_missing}. Focus on these as your immediate upskilling priority to double your marketability."
        )
    else:
        top_missing = ", ".join(missing_high[:5]) if missing_high else "foundational technologies"
        recommendation = (
            f"Your current profile shows entry-level awareness for {track}. Rapid improvement starts with: "
            f"{top_missing}. Developing 2-3 mini-projects using these will exponentially increase your resume's 'signal' to recruiters."
        )

    return {
        "missing_high": missing_high[:12],
        "missing_medium": missing_medium[:12],
        "coverage": coverage,
        "recommendation": recommendation,
        "is_top_performer": is_top_performer,
        "detected_track": track,
        "strengths": strengths,
        "weaknesses": weaknesses,
        "total_skills_found": total_skills,
        "track_core_found": track_core_found,
        "track_core_total": track_core_total
    }
