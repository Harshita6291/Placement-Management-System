import res10

test_cases = [
    "EXPERIENCE\ndata here\nPROJECTS\nproj here",
    "Experience:\ndata here\nProjects:\nproj here",
    " EXPERIENCE : \ndata here\n PROJECTS : \nproj here",
    "WORK EXPERIENCE\ndata here\nEDUCATION\nedu here",
]

for i, text in enumerate(test_cases, 1):
    print(f"\nTest case {i}:")
    sections = res10._get_sections(text)
    for key, content in sections.items():
        if content.strip():
            print(f"  [{key}]: {content.strip()}")

# Test specific robustness for "Harshita Upadhyay" resume pattern seen in screenshot
test_harshita = """
EDUCATION
...
EXPERIENCE
Research Intern, National Institute of Technology Kurukshetra August 2025 — Present
...
PROJECTS
...
"""
print("\nTest Harshita pattern:")
sections = res10._get_sections(test_harshita)
for key, content in sections.items():
    if content.strip():
        print(f"  [{key}]: {len(content)} chars")
