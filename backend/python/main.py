"""
Main FastAPI server for Resume Analysis.
Consolidates logic from modular res*.py files.
"""

import sys
import os
import base64
import json
from datetime import datetime
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase  # type: ignore[import-not-found]
from bson import ObjectId  # type: ignore

# Import modular components from res*.py
try:
    import res2  # type: ignore[import-not-found]
    import res4  # type: ignore[import-not-found]
    import res5  # type: ignore[import-not-found]
    import res6  # type: ignore[import-not-found]
    import res7  # type: ignore[import-not-found]
    import res8  # type: ignore[import-not-found]
    import res9  # type: ignore[import-not-found]
    import res10  # type: ignore[import-not-found]
    import res11  # type: ignore[import-not-found]
    import res12  # type: ignore[import-not-found]
    import res13  # type: ignore[import-not-found]
except ImportError:
    from . import res2, res4, res5, res6, res7, res8, res9, res10, res11, res12, res13 # type: ignore[import-not-found] # pylint: disable=import-error

# Load environment configuration
ENV_PATH = os.path.join(os.path.dirname(__file__), "..", ".env")
load_dotenv(ENV_PATH, override=True)

# ---------------------------------------------------------------------------
# MongoDB Database Configuration
# ---------------------------------------------------------------------------
MONGO_URI = os.getenv("MONGODB_URI", "mongodb://127.0.0.1:27017/pmsdb").strip().strip("'\"")
MONGO_CLIENT = None
DB_INSTANCE = None

async def get_db() -> AsyncIOMotorDatabase:  # type: ignore[type-arg]
    """Asynchronous connection manager for MongoDB, strictly locked to pmsdb."""
    global MONGO_CLIENT, DB_INSTANCE
    if DB_INSTANCE is None:
        MONGO_CLIENT = AsyncIOMotorClient(MONGO_URI)
        # Strictly enforce pmsdb as the target database
        db_name = "pmsdb" 
        DB_INSTANCE = MONGO_CLIENT[db_name]
        print(f"[FastAPI] Strictly connected to MongoDB Database: {db_name}")
    assert DB_INSTANCE is not None
    return DB_INSTANCE

# ---------------------------------------------------------------------------
# Pydantic Models
# ---------------------------------------------------------------------------
from pydantic import BaseModel, Field

class PlacementPredictionRequest(BaseModel):
    CGPA: Any = 7.5
    Experience: Any = 1
    Projects: Any = 2
    Workshops: Any = 1
    AptitudeTestScore: Any = 75.0
    StudentEmail: Optional[str] = None


# ---------------------------------------------------------------------------
# FastAPI Application Execution
# ---------------------------------------------------------------------------
app = FastAPI(title="PMS Resume Analysis API", version="4.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root_endpoint():
    """Root health check endpoint."""
    return {"message": "PMS Resume Analysis API is running."}

@app.get("/health")
async def health_check():
    """Detailed health check including DB connectivity."""
    try:
        database = await get_db()
        await database.command("ping")
        return {"status": "ok", "mongo_connected": True}
    except Exception as exc:  # pylint: disable=broad-exception-caught
        print(f"[Health] Check failed: {exc}")
        return {"status": "error", "mongo_connected": False}

@app.post("/api/predict-placement")
async def predict_placement(request: PlacementPredictionRequest):
    """Predicts placement probability using the new 5-feature ML model."""
    try:
        data = request.dict()
        email = data.get("StudentEmail")

        # Default resume signals (used for res13 analysis synthesis)
        resume_signals = {
            'ats_score': 0, 'tech_skills_count': 0, 'soft_skills_count': 0,
            'project_quality': 0, 'experience_depth': 0, 'achievements_count': 0,
            'certifications_count': 0, 'has_github': False, 'has_linkedin': False,
            'SoftSkillsRating': 0, 'Extracurricular': 0
        }

        student_record = {"email": email}
        skills_categorized = {"technical": [], "soft": [], "tools": [], "languages": []}

        # Load resume-based signals from DB if student email is provided
        if email:
            database = await get_db()
            students_col = database["students"]
            student = await students_col.find_one({"email": email})
            if student:
                student_record = student
                metrics = student.get("ats_metrics", {})

                if student.get("skills"):
                    skills_categorized["technical"] = student.get("skills", "").split(", ")

                resume_signals.update({
                    'ats_score': metrics.get('total_score', 0),
                    'tech_skills_count': metrics.get('tech_skills_count', 0),
                    'soft_skills_count': metrics.get('soft_skills_count', 0),
                    'project_quality': metrics.get('project_quality', 0),
                    'experience_depth': metrics.get('experience_depth', 0),
                    'achievements_count': metrics.get('achievements_count', 0),
                    'certifications_count': metrics.get('certifications_count', 0),
                    'has_github': metrics.get('has_github', False),
                    'has_linkedin': metrics.get('has_linkedin', False),
                    'SoftSkillsRating': metrics.get('SoftSkillsRating', 0),
                    'Extracurricular': metrics.get('Extracurricular', 0)
                })

        # Build synthetic skills if none found on resume
        if not skills_categorized["technical"] or skills_categorized["technical"] == [""]:
            if data.get("Projects", 0) > 0:
                skills_categorized["technical"] = ["Core Engineering", "Technical Documentation"]
            if data.get("CGPA", 0) > 8.0:
                skills_categorized["technical"].append("Problem Solving")
            if data.get("Experience", 0) > 0:
                skills_categorized["soft"] = ["Professional Communication", "Teamwork"]
            if not skills_categorized["technical"]:
                skills_categorized["technical"] = ["Fundamental Engineering"]

        # ---------------------------------------------------------------
        # 1. ML Prediction — pass the 5 core features to res12
        #    res12 maps: Experience <-- data["Experience"],
        #                Workshops/Certifications <-- data["Workshops"]
        # ---------------------------------------------------------------
        pred_data = {
            'CGPA': data.get('CGPA', 7.5),
            'Internships': data.get('Experience', 1),   # res12 maps Internships -> Experience
            'Projects': data.get('Projects', 2),
            'Workshops': data.get('Workshops', 1),      # res12 maps Workshops -> Workshops/Certifications
            'AptitudeTestScore': data.get('AptitudeTestScore', 75.0),
        }

        probability = res12.predict_placement_probability(pred_data)
        if probability is None:
            raise HTTPException(status_code=500, detail="Prediction model failed")

        # ---------------------------------------------------------------
        # 2. Synthesize Full Placement Analysis via res13
        # ---------------------------------------------------------------
        current_student_view = student_record.copy()
        current_student_view.update({
            "cgpa": data.get("CGPA"),
            "ssc_marks": student_record.get("ssc_marks", 75.0),
            "hsc_marks": student_record.get("hsc_marks", 75.0),
            "aptitude_score": data.get("AptitudeTestScore", 75.0)
        })

        mock_projects = [{"description": "Project Entry"} for _ in range(int(data.get("Projects", 0)))]
        mock_experience = [{"highlights": ["Professional experience"]} for _ in range(int(data.get("Experience", 0)))]
        mock_certs = [{} for _ in range(int(data.get("Workshops", 0)))]

        placement_analysis = await res13.generate_placement_analysis(
            probability,
            resume_signals['ats_score'],
            skills_categorized,
            mock_projects,
            mock_experience,
            current_student_view,
            certifications=mock_certs,
            achievements=[],
            personal_info={'github': resume_signals['has_github'], 'linkedin': resume_signals['has_linkedin']}
        )

        # ---------------------------------------------------------------
        # 3. SAVE TO DATABASE: Update the student record if email provided
        # ---------------------------------------------------------------
        if email:
            database = await get_db()
            students_col = database["students"]
            
            # Prepare update payload focused on the prediction results
            update_payload = {
                "cgpa": data.get("CGPA"),
                "aptitude_score": str(data.get("AptitudeTestScore")),
                "ats_metrics.placement_probability": probability,
                "ats_metrics.placement_analysis": placement_analysis,
                "last_predicted": datetime.now()
            }
            
            await students_col.update_one({"email": email}, {"$set": update_payload})
            print(f"[Prediction] Sync complete for {email}: {probability}%")

        return {
            "placement_probability": probability,
            "placement_analysis": placement_analysis,
            "message": "Prediction successful and synced to database"
        }
    except Exception as exc:
        print(f"[Prediction] Error: {exc}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(exc))


@app.post("/api/admin/retrain-placement-model")
async def retrain_model():
    """Triggers retraining of the placement prediction model."""
    success, msg = res12.trigger_retraining()
    if not success:
        raise HTTPException(status_code=500, detail=f"Retraining failed: {msg}")
    return {"message": "Model retraining successful", "details": msg}

@app.post("/api/analyze-resume-by-id/{student_id}")
async def analyze_student_resume(student_id):
    """Retrieves a student's resume from DB and performs full analysis."""
    database = await get_db()
    students_col = database["students"]

    try:
        obj_id = ObjectId(student_id)
        student = await students_col.find_one({"_id": obj_id})
    except Exception as exc:  # pylint: disable=broad-exception-caught
        raise HTTPException(status_code=400, detail="Invalid student ID format") from exc

    if not student or not student.get("resumeData"):
        raise HTTPException(status_code=404, detail="Student or resume not found")

    try:
        pdf_bytes = base64.b64decode(student["resumeData"])
        text = res2.extract_text_from_pdf(pdf_bytes)

        # Core Extraction
        print(f"[Analysis] Extracted Text Length: {len(text)}")
        print(f"[Analysis] Text Snippet (First 500): {text[:500]}")
        
        projects = res10.extract_projects(text)
        print(f"[Analysis] Extracted Projects Count: {len(projects)}")
        if not projects:
            print("[Analysis] PROJECTS MISSING! Dumping Project Section Text...")
            # Try to find where projects might be
            lower = text.lower()
            idx = lower.find('project')
            if idx != -1:
                print(f"[Analysis] 'project' keyword found at index {idx}. Context: {text[idx:idx+200]}")
            else:
                print("[Analysis] 'project' keyword NOT found in text.")

        experience = res10.extract_experience(text)
        certs = res10.extract_certifications(text)
        achievements = res10.extract_achievements(text)
        skills = res5.extract_skills(text) or {}
        personal_info = res11.extract_personal_info(text) or {}

        # Core Analysis Pipeline
        original_score, breakdown, strengths, weaknesses = res6.calculate_ats_score(
            text, skills, projects, experience, certs, achievements
        )
        
        # Force additive logic: ensure final_score is sum of the breakdown
        score = sum(breakdown.values())
        print(f"[Analysis] Score Calculated: {score} | Breakdown: {breakdown}")
        
        # Use locally available res4.SKILL_DB safely
        skill_db_ref = getattr(res4, "SKILL_DB", {})
        gaps = res7.skill_gap_analysis(skills, skill_db_ref if isinstance(skill_db_ref, dict) else {})
        
        # Enhanced tips
        advice = res8.get_ats_advice(score, strengths, weaknesses, gaps, breakdown)
        
        # Placement Prediction Integration
        placement_prob = 0
        academic_metrics = {}
        try:
            # Ensure skills is a valid dict (defensive)
            if not isinstance(skills, dict):
                skills = {"technical": [], "soft": [], "tools": [], "languages": []}
            # Check for training keywords
            text_lower = text.lower()
            has_training = any(k in text_lower for k in ['training', 'placement preparation', 'mock interview', 'bootcamp'])
            
            # Extract extended metrics
            academic_metrics = res11.extract_academic_metrics(text) or {}
            extracurricular_status = res10.analyze_extracurriculars(text)
            soft_skills_rating = res10.analyze_soft_skills_rating(text, [s for sublist in skills.values() for s in sublist])
            
            # Compute rich resume-level signals for dynamic prediction
            tech_skills_count = len(skills.get('technical', [])) + len(skills.get('languages', []))
            soft_skills_count = len(skills.get('soft', []))
            
            # Project quality: average description length
            proj_quality = 0.0
            if projects:
                proj_quality = sum(len(str(p.get('description', ''))) for p in projects) / max(len(projects), 1)
            
            # Experience depth: total highlights/bullet points
            exp_depth = 0
            if experience:
                for exp_item in experience:
                    exp_depth += len(exp_item.get('highlights', []))
            
            pred_data = {
                'CGPA': float(student.get('cgpa') or academic_metrics.get('cgpa') or 7.5),
                'Internships': len(experience) if experience else 0,
                'Projects': len(projects) if projects else 1,
                'Workshops': len(certs) if certs else academic_metrics.get('workshops', 0),
                'AptitudeTestScore': float(student.get('aptitude_score') or academic_metrics.get('aptitude') or 75.0),
                'ats_score': score,
                # NEW: Resume-level signals for dynamic adjustment
                'tech_skills_count': tech_skills_count,
                'soft_skills_count': soft_skills_count,
                'project_quality': proj_quality,
                'experience_depth': exp_depth,
                'achievements_count': len(achievements) if achievements else 0,
                'certifications_count': len(certs) if certs else 0,
                'has_github': bool(personal_info.get('github')),
                'has_linkedin': bool(personal_info.get('linkedin')),
            }
                
            placement_prob = res12.predict_placement_probability(pred_data) or 0
        except Exception as e:
            print(f"[Analysis] Placement prediction skipped: {e}")
            import traceback
            traceback.print_exc()

        # Synthesized Placement Analysis (Advanced v3.0)
        placement_analysis = {}
        try:
            current_student_view = student.copy()
            if academic_metrics:
                current_student_view.update({
                    "cgpa": academic_metrics.get("cgpa", student.get("cgpa", 7.5)),
                    "ssc_marks": academic_metrics.get("ssc", student.get("ssc_marks", 75.0)),
                    "hsc_marks": academic_metrics.get("hsc", student.get("hsc_marks", 75.0)),
                    "aptitude_score": academic_metrics.get("aptitude", student.get("aptitude_score", 75.0))
                })

            placement_analysis = await res13.generate_placement_analysis(
                placement_prob if placement_prob else 0,
                score,
                skills,
                projects,
                experience,
                current_student_view,
                certifications=certs,
                achievements=achievements,
                personal_info=personal_info
            )
        except Exception as e:
            print(f"[Analysis] Synthesis failed: {e}")
            import traceback
            traceback.print_exc()

        # Role suggestions (Enhanced)
        roles = res9.suggest_roles(skills, ats_score=score, placement_prob=placement_prob)

        # ---------------------------------------------------------------
        # Extract education details (branch, course, year)
        # ---------------------------------------------------------------
        education_details = {}
        try:
            education_details = res11.extract_education_details(text) or {}
        except Exception as e:
            print(f"[Analysis] Education detail extraction skipped: {e}")

        # ---------------------------------------------------------------
        # Prepare Update Payload
        # ---------------------------------------------------------------
        update_data = {
            "resumeText": text,
            "ats_metrics": {
                "total_score": score,
                "breakdown": breakdown,
                "summary": _generate_summary(score, skills, projects),
                "placement_probability": placement_prob,
                "placement_analysis": placement_analysis,
                "score_history": (student.get("ats_metrics") or {}).get("score_history", []) + [{
                    "score": score,
                    "timestamp": datetime.now().isoformat(),
                    "label": datetime.now().strftime("%b %d")
                }]
            },
            "suggested_roles": roles,
            "extracted_skills": skills,
            "resume_projects": projects,
            "resume_experience": experience,
            "resume_certifications": certs,
            "resume_achievements": achievements,
            "resume_recommendations": advice,
            "resume_strengths": strengths,
            "resume_weaknesses": weaknesses,
            "resume_gaps": gaps,
            "last_analyzed": ObjectId()
        }

        # ---------------------------------------------------------------
        # AUTO-POPULATE ALL Profile Fields from Resume (ALWAYS update)
        # These are always overwritten with the latest resume data.
        # ---------------------------------------------------------------

        # Name & Phone (always update if extracted)
        if personal_info.get("name"):
            update_data["name"] = personal_info["name"]
        if personal_info.get("phone"):
            update_data["phone"] = personal_info["phone"]

        # GitHub & LinkedIn profiles
        if personal_info.get("github"):
            update_data["github"] = personal_info["github"]
        if personal_info.get("linkedin"):
            update_data["linkedin"] = personal_info["linkedin"]

        # Academic metrics (ALWAYS update — uses latest resume data)
        if academic_metrics:
            cgpa_val = academic_metrics.get("cgpa", 0)
            if cgpa_val and float(cgpa_val) > 0:
                update_data["cgpa"] = float(cgpa_val)
            ssc_val = academic_metrics.get("ssc", 0)
            if ssc_val and float(ssc_val) > 0:
                update_data["ssc_marks"] = str(ssc_val)
            hsc_val = academic_metrics.get("hsc", 0)
            if hsc_val and float(hsc_val) > 0:
                update_data["hsc_marks"] = str(hsc_val)
            apt_val = academic_metrics.get("aptitude", 0)
            if apt_val and float(apt_val) > 0:
                update_data["aptitude_score"] = str(apt_val)

        # Education details: branch, course, year
        if education_details.get("branch"):
            update_data["branch"] = education_details["branch"]
        if education_details.get("course"):
            update_data["course"] = education_details["course"]
        if education_details.get("year"):
            update_data["year"] = education_details["year"]

        # Flatten skills into comma-separated string for the main profile field
        all_flattened_skills = []
        for cat_skills in skills.values():
            if isinstance(cat_skills, list):
                all_flattened_skills.extend(cat_skills)
        if all_flattened_skills:
            update_data["skills"] = ", ".join(sorted(list(set(all_flattened_skills))))

        # ---------------------------------------------------------------
        # FINAL DB SAVE: Extract Education List and Save
        # ---------------------------------------------------------------
        try:
            edu_list = res10.extract_education(text)
            update_data["resume_education"] = edu_list
        except Exception as e:
            print(f"[Analysis] Education list extraction failed: {e}")
            update_data["resume_education"] = []

        await students_col.update_one({"_id": obj_id}, {"$set": update_data})

        # Build a safe profile snapshot to return to the frontend
        updated_profile = {}
        for field in ["name", "phone", "email", "cgpa", "skills", "branch", "course",
                       "year", "studentId", "github", "linkedin", "ssc_marks", "hsc_marks", "aptitude_score"]:
            # Prefer the freshly-extracted data, else fall back to existing student record
            if field in update_data:
                updated_profile[field] = update_data[field]
            elif field in student:
                updated_profile[field] = student[field]

        return {
            "message": "Full analysis complete",
            "result": {
                "ats_metrics": update_data["ats_metrics"],
                "extracted_skills": skills,
                "suggested_roles": roles,
                "resume_projects": projects,
                "resume_experience": experience,
                "resume_certifications": certs,
                "resume_achievements": achievements,
                "recommendations": advice,
                "resume_strengths": strengths,
                "resume_weaknesses": weaknesses,
                "resume_gaps": gaps,
            },
            "updated_profile": updated_profile
        }
    except Exception as exc:  # pylint: disable=broad-exception-caught
        print(f"[Analysis] Failure: {exc}")
        import traceback
        traceback.print_exc()
        detail_msg = str(exc) if str(exc) else "Analysis failed"
        raise HTTPException(status_code=500, detail=detail_msg) from exc


def _generate_summary(score: int, skills: dict, projects: list) -> str:
    """Generate a human-readable summary of the analysis."""
    skill_count = sum(len(v) for v in skills.values()) if isinstance(skills, dict) else 0
    project_count = len(projects) if projects else 0

    parts = [f"Resume analyzed with an ATS score of {score}/100."]

    if skill_count > 0:
        parts.append(f"Found {skill_count} relevant skills across categories.")
    
    if project_count > 0:
        parts.append(f"Identified {project_count} project{'s' if project_count != 1 else ''}.")

    if score >= 75:
        parts.append("Your resume is well-optimized for ATS systems.")
    elif score >= 50:
        parts.append("Good foundation with room for targeted improvements.")
    else:
        parts.append("Significant improvements needed to pass ATS screening.")

    return " ".join(parts)


@app.get("/api/student-analysis/{email}")
async def get_student_metrics(email):
    """Fetches the existing analysis results for a student by email."""
    database = await get_db()
    students_col = database["students"]
    student = await students_col.find_one({"email": email}, {"password": 0, "resumeData": 0})
    if not student:
        raise HTTPException(status_code=404, detail="Student record not found")

    return {
        "student": res2.serialize_doc(student),
        "has_analysis": bool(student.get("ats_metrics")),
        "ats_metrics": student.get("ats_metrics"),
        "extracted_skills": student.get("extracted_skills"),
        "suggested_roles": student.get("suggested_roles"),
        "resume_projects": student.get("resume_projects"),
        "resume_experience": student.get("resume_experience"),
        "resume_certifications": student.get("resume_certifications"),
        "resume_achievements": student.get("resume_achievements"),
        "resume_recommendations": student.get("resume_recommendations"),
        "resume_strengths": student.get("resume_strengths"),
        "resume_weaknesses": student.get("resume_weaknesses"),
        "resume_gaps": student.get("resume_gaps"),
    }

@app.on_event("startup")
async def handle_startup():
    """Initializes DB connection on server start."""
    print("--- [SYSTEM] NEW RESUME EXTRACTION LOGIC LOADED v3.0 ---")
    await get_db()

if __name__ == "__main__":
    import uvicorn  # type: ignore[import-not-found]
    uvicorn.run(app, host="0.0.0.0", port=8000)
