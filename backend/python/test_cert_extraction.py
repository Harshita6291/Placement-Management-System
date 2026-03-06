"""Test the improved certification extraction logic."""
import res10

# Simulate the extracted text from the user's resume
test_text = """
CERTIFICATIONS
Google Analytics for Beginners
Goldman Sachs’s Software Engineering on Forage
W.H.O. Ethics and Governance of Artificial Intelligence for Health
Machine Learning using Python, NIELIT

ACHIEVEMENTS
"""

certs = res10.extract_certifications(test_text)
print(f"Total certifications extracted: {len(certs)}")
print("=" * 60)
for i, cert in enumerate(certs, 1):
    print(f"  {i}. {cert}")

# Expected correct output:
expected = [
    "Google Analytics for Beginners",
    "Goldman Sachs’s Software Engineering on Forage",
    "W.H.O. Ethics and Governance of Artificial Intelligence for Health",
    "Machine Learning using Python, NIELIT"
]

# Validate
assert len(certs) == 4, f"FAIL: Expected 4 certifications, got {len(certs)}"
for i, name in enumerate(expected):
    assert certs[i] == name, f"FAIL: Expected '{name}', got '{certs[i]}'"

print("\nPASS: Correctly extracted all 4 certifications as separate entries!")

# Test with bullets
test_text_bullets = """
CERTIFICATIONS
• AWS Cloud Practitioner
• Microsoft Azure Fundamentals (AZ-900)
• Cisco Certified Network Associate (CCNA)
"""
certs_bullets = res10.extract_certifications(test_text_bullets)
print(f"\nTest with Bullets - Total: {len(certs_bullets)}")
for i, cert in enumerate(certs_bullets, 1):
    print(f"  {i}. {cert}")
assert len(certs_bullets) == 3, f"FAIL: Expected 3 certifications, got {len(certs_bullets)}"
print("PASS: Bullets test passed!")
