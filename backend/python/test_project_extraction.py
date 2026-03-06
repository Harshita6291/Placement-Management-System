"""Test the improved project extraction logic."""
import res10

# Simulate the extracted text from the user's resume
test_text = """
EXPERIENCE
Research Intern, National Institute of Technology Kurukshetra          June 2025 - Present
- Under the guidance of Dr. Ghanpriya Singh, developed a high-accuracy emotion classification framework using the DREAMER dataset by implementing a hybrid model that combines Random Forest with an attention-based neural network.
- Utilized Python, PyTorch, and the DEAP framework for signal processing and exploratory data analysis (EDA), creating impactful visualizations with Matplotlib and Seaborn to enhance result interpretability.

PROJECTS
Civic Issue Reporting Platform | Python, Flask, Gemini API, Bootstrap
- Developed a full-stack web platform for citizens to report issues and for authorities to manage them via a dedicated analytics dashboard.
- Integrated Google's Gemini API to provide instant, AI-generated self-help suggestions, reducing the immediate load on civic bodies.
- Engineered the backend with Python and Flask to handle the complete complaint lifecycle, including registration, status tracking, and image uploads, while building a responsive dual-portal UI with Bootstrap and Jinja2.
Smart Attendance System with Liveness Detection | Python, OpenCV, TensorFlow
- Developed a real-time attendance system using facial recognition that incorporates an anti-spoofing mechanism to distinguish between a live person and a photo or video.
- Engineered a liveness detection module by training a custom CNN that analyzes subtle textural patterns and micro-movements to prevent fraudulent check-ins.
- Implemented face encoding and recognition using Dlib's facial landmarks, logging attendance records with timestamps to a secure database for verification.
Real Time Digit Recommendation | Python, TensorFlow, OpenCV
- Built a CNN model for classifying digits (0-9) with advanced preprocessing (grayscale, histogram equalization, normalization).
- Applied augmentation and dropout for better generalization and regularization.

TECHNICAL SKILLS
Languages & Frameworks:
Python, C++, JavaScript
"""

projects = res10.extract_projects(test_text)
print(f"Total projects extracted: {len(projects)}")
print("=" * 60)
for i, p in enumerate(projects, 1):
    print(f"  {i}. {p['name']}")
    print(f"     Technologies: {p['technologies']}")
    desc = p['description']
    desc_preview = desc[:120] + "..." if len(desc) > 120 else desc
    print(f"     Description: {desc_preview}")
    print()

# Validate
assert len(projects) == 3, f"FAIL: Expected 3 projects, got {len(projects)}"
print("PASS: Correctly extracted exactly 3 projects!")

# Test 2: Different format (no pipe separators)
test_text_2 = """
PROJECTS
E-Commerce Web Application
- Built a full-stack e-commerce platform using React and Node.js.
- Implemented user authentication, product catalog, and payment integration.
- Deployed on AWS with Docker containers.

Weather Dashboard
- Created a real-time weather monitoring dashboard using Python and Flask.
- Integrated OpenWeatherMap API for live data feeds.

Machine Learning Pipeline
Built an end-to-end ML pipeline for sentiment analysis.
Used scikit-learn, NLTK, and deployed on Heroku.

EDUCATION
"""

projects2 = res10.extract_projects(test_text_2)
print(f"\nTest 2 - Total projects extracted: {len(projects2)}")
for i, p in enumerate(projects2, 1):
    print(f"  {i}. {p['name']}")
assert len(projects2) == 3, f"FAIL: Expected 3 projects, got {len(projects2)}"
print("PASS: Test 2 also passed!")

# Test 3: Format with bullet symbols
test_text_3 = """
PROJECTS
Student Management System | Java, Spring Boot, MySQL
* Designed and implemented a REST API for managing student records.
* Created a responsive frontend using React and Material UI.
* Integrated JWT authentication for secure access.

Portfolio Website
* Built a personal portfolio using HTML, CSS, and JavaScript.
* Added smooth animations with GSAP library.

SKILLS
"""

projects3 = res10.extract_projects(test_text_3)
print(f"\nTest 3 - Total projects extracted: {len(projects3)}")
for i, p in enumerate(projects3, 1):
    print(f"  {i}. {p['name']}")
assert len(projects3) == 2, f"FAIL: Expected 2 projects, got {len(projects3)}"
print("PASS: Test 3 also passed!")
