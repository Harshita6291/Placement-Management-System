import asyncio
import sys
import os

# Add current dir to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

import res13

async def test():
    student_data = {"cgpa": 8.03, "aptitude_score": 89}
    skills = {"technical": ["python", "javascript", "react"]}
    projects = [{}, {}] # 2 projects
    experience = [{}] # 1 exp
    
    print("Testing Robust Prediction + Gemini Description...")
    analysis = await res13.generate_placement_analysis(
        placement_prob=34.0, # The "old" low ML score
        ats_score=75,
        skills=skills,
        projects=projects,
        experience=experience,
        student_data=student_data
    )
    
    print(f"\n--- RESULTS ---")
    print(f"Final Combined Score: {analysis['combined_score']}% (Old was 34%)")
    print(f"Persona: {analysis['persona']}")
    print(f"Why (Gemini): {analysis['persona_description']}")

if __name__ == "__main__":
    asyncio.run(test())
