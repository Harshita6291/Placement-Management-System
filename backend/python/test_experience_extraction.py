"""Test the improved experience extraction logic."""
import res10

# Simulate the extracted text from the user's resume
test_text = """
EXPERIENCE
National Fertilizers Limited                     May 2024 - June 2024
Summer Intern
• Successfully created Employee DataFlow, an automated employee data management system featuring employee details, salary, and leave tracking modules.
• Streamlined workflows using HTML, CSS, Java, SQL and Tomcat Apache ensuring scalable and efficient application performance.

TECHNICAL SKILLS
"""

experience = res10.extract_experience(test_text)
print(f"Total experiences extracted: {len(experience)}")
print("=" * 60)
for i, exp in enumerate(experience, 1):
    print(f"  {i}. Company: {exp['company']}")
    print(f"     Role: {exp['role']}")
    print(f"     Duration: {exp['duration']}")
    print(f"     Highlights count: {len(exp['highlights'])}")
    for h in exp['highlights']:
        print(f"      - {h}")
    print()

# Validate
assert len(experience) == 1, f"FAIL: Expected 1 experience, got {len(experience)}"
assert "National Fertilizers" in experience[0]['company'], "FAIL: Company name mismatch"
assert "Summer Intern" in experience[0]['role'], "FAIL: Role mismatch"
print("PASS: Correctly grouped company and role!")

# Test 2: Two different companies
test_text_2 = """
EXPERIENCE
Google                                       Jan 2020 - Present
Software Engineer
- Working on search infrastructure.
- Optimized query latency by 20%.

Microsoft                                     June 2018 - Dec 2019
Program Manager
- Led a team of 5 engineers.
"""

experience2 = res10.extract_experience(test_text_2)
print(f"\nTest 2 - Total experiences extracted: {len(experience2)}")
for i, exp in enumerate(experience2, 1):
    print(f"  {i}. Company: {exp['company']}, Role: {exp['role']}")
assert len(experience2) == 2, f"FAIL: Expected 2 experiences, got {len(experience2)}"
print("PASS: Test 2 passed!")
