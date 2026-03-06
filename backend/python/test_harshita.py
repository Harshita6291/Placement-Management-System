"""Test extraction with Harshita's resume pattern - detailed structured output."""
import json
import res10

test_text = """Harshita Upadhyay
harshitaupadhyay315@gmail.com | 8937988072
Mathura, India

EDUCATION
Banasthali Vidyapith, Rajasthan July 2023 - June 2027
Bachelor of Technology in Computer Science - CGPA: 8.03

EXPERIENCE
Research Intern, National Institute of Technology Kurukshetra August 2025 - Present
Under the guidance of Dr. Ghanpriya Singh, developed a high-accuracy emotion classification framework.
Utilized Python, PyTorch, and the DEAP framework for signal processing.

PROJECTS
Civic Issue Reporting Platform | Python, Flask, Gemini API, Bootstrap
Developed a full-stack web platform for citizens to report issues.

CERTIFICATIONS
Google Analytics for Beginners
Goldman Sachs Software Engineering on Forage
Machine Learning using Python, NIELIT

ACHIEVEMENTS
Won first prize in hackathon
"""

experience = res10.extract_experience(test_text)
certs = res10.extract_certifications(test_text)
projects = res10.extract_projects(test_text)
achievements = res10.extract_achievements(test_text)

result = {
    "experience_count": len(experience),
    "experience": experience,
    "certifications_count": len(certs),
    "certifications": certs,
    "projects_count": len(projects),
    "projects": [{"name": p["name"], "desc_len": len(p.get("description",""))} for p in projects],
    "achievements_count": len(achievements),
    "achievements": achievements
}

with open("test_results.json", "w", encoding="utf-8") as f:
    json.dump(result, f, indent=2, ensure_ascii=False)

print("DONE")
