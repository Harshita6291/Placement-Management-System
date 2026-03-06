"""
Advanced Career Path Recommendation Engine.
Maps valid skills, ATS scores, and placement probabilities to specific career roles.
Provides detailed roadmaps and actionable advice.
"""

def suggest_roles(skills, ats_score=0, placement_prob=0):
    """
    Suggests career roles based on a comprehensive analysis of:
    1. Extracted Skills (Technical, Tools, Soft Skills)
    2. ATS Resume Score (Readability & Content Quality)
    3. Placement Probability (Likelihood of getting placed)
    
    Returns a list of role objects with:
    - title
    - match_percentage
    - specific_roadmap (list of steps)
    - missing_skills (list)
    - reason (explanation)
    """
    
    # 1. Normalize Inputs
    flat_skills = set()
    if isinstance(skills, dict):
        for category in skills.values():
            if isinstance(category, list):
                for s in category:
                    flat_skills.add(str(s).lower().strip())
    elif isinstance(skills, list):
        for s in skills:
            flat_skills.add(str(s).lower().strip())

    # 2. Comprehensive Role Database with Roadmaps
    CAREER_PATHS = {
        "Full Stack Developer": {
            "keywords": {"html", "css", "javascript", "react", "node", "express", "mongodb", "sql", "git", "rest api", "typescript", "redux"},
            "min_ats": 60,
            "min_prob": 50,
            "roadmap": [
                "Master HTML5, CSS3, and Modern JavaScript (ES6+)",
                "Learn a Frontend Framework (React, Vue, or Angular)",
                "Build a RESTful API with Node.js/Express or Python/Django",
                "Understand Database Design (SQL & NoSQL)",
                "Deploy a full-stack application to cloud (Vercel/Heroku/AWS)"
            ],
            "description": "Builds both client-side and server-side software."
        },
        "Data Scientist": {
            "keywords": {"python", "r", "sql", "machine learning", "pandas", "numpy", "scikit-learn", "tensorflow", "pytorch", "statistics", "data visualization", "tableau", "power bi"},
            "min_ats": 65,
            "min_prob": 60,
            "roadmap": [
                "Master Python and key libraries (Pandas, NumPy)",
                "Solidify understanding of Statistics and Probability",
                "Learn Machine Learning algorithms (Regression, Classification, Clustering)",
                "Build projects using Scikit-Learn/TensorFlow",
                "Learn Data Visualization (Matplotlib, Seaborn, Tableau)"
            ],
            "description": "Extracts insights from data using statistical methods and ML."
        },
        "Frontend Developer": {
            "keywords": {"html", "css", "javascript", "react", "vue", "angular", "typescript", "tailwind", "bootstrap", "figma", "responsive design"},
            "min_ats": 55,
            "min_prob": 40,
            "roadmap": [
                "Deep dive into HTML, CSS, and JavaScript DOM manipulation",
                "Learn React.js or Vue.js ecosystem",
                "Master CSS Frameworks (Tailwind CSS, Bootstrap)",
                "Learn Version Control (Git/GitHub)",
                "Build a responsive portfolio website"
            ],
            "description": "Focuses on the visual and interactive elements of web applications."
        },
        "Backend Developer": {
            "keywords": {"python", "java", "node", "c#", "golang", "sql", "mongodb", "redis", "docker", "kubernetes", "aws", "api design"},
            "min_ats": 60,
            "min_prob": 50,
            "roadmap": [
                "Pick a backend language (Node.js, Python, Java, Go)",
                "Master Database Management (SQL & NoSQL)",
                "Learn API Design (REST & GraphQL)",
                "Understand Authentication & Security (JWT, OAuth)",
                "Learn Basics of DevOps (Docker, CI/CD)"
            ],
            "description": "Handles server-side logic, databases, and APIs."
        },
        "DevOps Engineer": {
            "keywords": {"linux", "bash", "python", "docker", "kubernetes", "aws", "azure", "jenkins", "ci/cd", "terraform", "ansible", "git"},
            "min_ats": 70,
            "min_prob": 60,
            "roadmap": [
                "Master Linux System Administration & Bash Scripting",
                "Learn Containerization (Docker) & Orchestration (Kubernetes)",
                "Understand Cloud Providers (AWS/Azure/GCP)",
                "Implement CI/CD Pipelines (Jenkins, GitHub Actions)",
                "Learn Infrastructure as Code (Terraform)"
            ],
            "description": "Bridges gap between development and operations via automation."
        },
        "Mobile App Developer": {
            "keywords": {"java", "kotlin", "swift", "flutter", "react native", "android", "ios", "firebase", "mobile ui"},
            "min_ats": 60,
            "min_prob": 50,
            "roadmap": [
                "Choose a path: Native (Kotlin/Swift) or Cross-Platform (Flutter/React Native)",
                "Learn Mobile UI/UX Principles",
                "Understand State Management",
                "Integrate APIs and Local Storage",
                "Publish an app to Play Store or App Store"
            ],
            "description": "Creates applications for mobile devices."
        },
        "Machine Learning Engineer": {
            "keywords": {"python", "tensorflow", "pytorch", "keras", "opencv", "nlp", "deep learning", "deployment", "mlops", "docker"},
            "min_ats": 75,
            "min_prob": 65,
            "roadmap": [
                "Master Python & Math for ML (Linear Algebra, Calculus)",
                "Learn Deep Learning Frameworks (PyTorch/TensorFlow)",
                "Understand Model Deployment & Serving (Flask/FastAPI)",
                "Learn MLOps basics (Model Versioning, Monitoring)",
                "Build and deploy an end-to-end ML application"
            ],
            "description": "Designs and deploys machine learning models into production."
        },
        "UI/UX Designer": {
            "keywords": {"figma", "adobe xd", "sketch", "prototyping", "wireframing", "user research", "html", "css", "usability testing"},
            "min_ats": 50,
            "min_prob": 40,
            "roadmap": [
                "Learn Design Verification & Wireframing",
                "Master Design Tools (Figma, Adobe XD)",
                "Understand User Research & Persona Creation",
                "Learn Basics of HTML/CSS for developer handoff",
                "Build a extensive Design Portfolio"
            ],
            "description": "Designs user interfaces and experiences for digital products."
        },
        "Cybersecurity Analyst": {
            "keywords": {"networking", "linux", "python", "penetration testing", "ethical hacking", "firewalls", "siem", "wireshark", "security", "cryptography"},
            "min_ats": 65,
            "min_prob": 55,
            "roadmap": [
                "Master Networking Fundamentals (TCP/IP, OSI)",
                "Learn Linux & Scripting (Python/Bash)",
                "Understand Common Attacks (OWASP Top 10)",
                "Learn Security Tools (Wireshark, Metasploit, Nmap)",
                "Get Certified (CompTIA Security+, CEH)"
            ],
            "description": "Protects systems and networks from cyber threats."
        },
        "Product Manager": {
            "keywords": {"agile", "scrum", "product roadmap", "user stories", "jira", "communication", "market research", "analytics", "strategy"},
            "min_ats": 65,
            "min_prob": 50,
            "roadmap": [
                "Understand Agile & Scrum Methodologies",
                "Learn to write User Stories & Requirements",
                "Master Data Analytics for decision making",
                "Learn Tooling (Jira, Confluence, Trello)",
                "Build a side project managing it like a product"
            ],
            "description": "Oversees product development from strategy to execution."
        },
        "Cloud Architect": {
            "keywords": {"aws", "azure", "gcp", "cloud formation", "networking", "security", "system design", "microservices", "serverless"},
            "min_ats": 80,
            "min_prob": 70,
            "roadmap": [
                "Deep dive into a Cloud Platform (AWS/Azure)",
                "Master Networking & Security in Cloud",
                "Learn System Design & Microservices Architecture",
                "Understand Cost Management & Optimization",
                "Get Professional Architect Certification"
            ],
            "description": "Designs and manages cloud computing strategies."
        },
         "QA Automation Engineer": {
            "keywords": {"selenium", "java", "python", "junit", "testng", "cucumber", "api testing", "cicd", "jira", "manual testing"},
            "min_ats": 55,
            "min_prob": 45,
            "roadmap": [
                "Understand Software Testing Life Cycle (STLC)",
                "Learn a Programming Language (Java/Python)",
                "Master Selenium WebDriver",
                "Learn API Testing (Postman, RestAssured)",
                "Integrate Tests into CI/CD Pipelines"
            ],
            "description": "Automates software testing to ensure quality."
        }
    }
    
    # 3. Analyze & Score
    scored_roles = []
    
    for title, role_info in CAREER_PATHS.items():
        # A. Skill Match Score (50%)
        # Count intersection of student skills vs role keywords
        role_keywords = role_info.get("keywords", set())
        if not isinstance(role_keywords, set):
            role_keywords = set()
            
        matched_keywords = {k for k in role_keywords if any(s == k or s in k or k in s for s in flat_skills)}
        missing_keywords = role_keywords - matched_keywords
        
        # Jaccard-ish similarity but weighted towards presence
        if not role_keywords:
            skill_score = 0
        else:
            skill_score = (len(matched_keywords) / len(role_keywords)) * 100
            
        # B. ATS Score Compatibility (25%)
        # If student's ATS < min_ats, penalize
        ats_factor = 1.0
        # Use explicit casting to satisfy linter for mixed dictionary values
        raw_min_ats = role_info.get("min_ats", 0)
        min_ats = int(raw_min_ats) if isinstance(raw_min_ats, (int, float, str)) else 0
        
        if ats_score > 0:
            if ats_score >= min_ats:
                ats_factor = 1.0
            else:
                # Penalty: -2% for every 1 point below min
                diff = min_ats - ats_score
                ats_factor = max(0.5, 1.0 - (diff * 0.02))
        
        # C. Placement Probability Compatibility (25%)
        # If student's prob < min_prob, penalize
        prob_factor = 1.0
        raw_min_prob = role_info.get("min_prob", 0)
        min_prob = int(raw_min_prob) if isinstance(raw_min_prob, (int, float, str)) else 0
        
        if placement_prob > 0:
            if placement_prob >= min_prob:
                prob_factor = 1.0
            else:
                # Penalty: -1% for every 1 point below min
                diff = min_prob - placement_prob
                prob_factor = max(0.6, 1.0 - (diff * 0.01))
                
        # Final weighted score
        # Base weight on Skill Match (60%)
        # But allow high ATS/Prob to boost 'reach' roles or low ATS/Prob to suppress 'unrealistic' roles
        
        # Skill score 60%, ATS 20%, Placement Prob 20%
        # However, if skill score is very low, we still want to show a base match if ATS/Prob are high
        
        # NEW: Baseline score (40% comes from ATS/Prob if they are good)
        ats_contribution = (float(ats_score) / 100.0) * 20.0 * float(ats_factor)
        prob_contribution = (float(placement_prob) / 100.0) * 20.0 * float(prob_factor)
        skill_contribution = (float(skill_score) / 100.0) * 60.0
        
        final_score = skill_contribution + ats_contribution + prob_contribution
        
        # Calibration: If a student has TOP ats/prob, they should have at least 50% match for relevant roles
        if ats_score > 80 and placement_prob > 80 and final_score < 50:
            final_score = max(final_score, 50.0 + (skill_score * 0.2))

        # Normalize
        final_score = min(100.0, final_score)
        
        # Generate Reason
        reasons = []
        if skill_score > 70:
            reasons.append("Excellent skill alignment")
        elif skill_score > 40:
            reasons.append("Strong technical foundation")
        elif skill_score > 10:
            reasons.append("Partial skill match")
        
        if ats_score >= min_ats + 10:
            reasons.append("Top-tier professional profile")
        elif ats_score >= min_ats:
            reasons.append("Profile meets industry standards")
        
        if placement_prob >= 80:
            reasons.append("High marketability")
        elif placement_prob >= 50:
            reasons.append("Good placement outlook")
            
        reason_str = ", ".join(reasons) if reasons else "Shows potential based on profile quality"
        
        scored_roles.append({
            "title": str(title),
            "match_percentage": int(round(float(final_score))),
            "missing_skills": list(missing_keywords)[:5],
            "roadmap": list(role_info["roadmap"]) if isinstance(role_info["roadmap"], list) else [],
            "reason": str(reason_str),
            "description": str(role_info.get("description", ""))
        })
        
    # 4. Sort and Filter
    # Sort by match percentage DESC
    scored_roles.sort(key=lambda x: x["match_percentage"], reverse=True)
    
    # Return top 6
    return scored_roles[:6]
