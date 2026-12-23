# CareerPilot - Skill Gap Analysis Service

ROLE_SKILLS = {

    "Python Developer": [
        "Python",
        "Object-Oriented Programming",
        "Data Structures and Algorithms",
        "SQL",
        "Git",
        "REST APIs",
        "Testing"
    ],

    "Frontend Developer": [
        "HTML",
        "CSS",
        "JavaScript",
        "React",
        "Responsive Design",
        "REST APIs",
        "Git"
    ],

    "Backend Developer": [
        "Python",
        "FastAPI",
        "SQL",
        "REST APIs",
        "Database Management",
        "Authentication",
        "Git",
        "Testing"
    ],

    "Data Analyst": [
        "Python",
        "SQL",
        "Excel",
        "Statistics",
        "Data Visualization",
        "Power BI",
        "Pandas"
    ],

    "Machine Learning Engineer": [
        "Python",
        "Statistics",
        "Linear Algebra",
        "Machine Learning",
        "NumPy",
        "Pandas",
        "Scikit-learn",
        "Git"
    ]
}


def normalize_skill(skill: str) -> str:
    """Normalize skill names for comparison."""

    aliases = {
        "js": "javascript",
        "html5": "html",
        "css3": "css",
        "oop": "object-oriented programming",
        "dsa": "data structures and algorithms",
        "sklearn": "scikit-learn",
        "powerbi": "power bi"
    }

    normalized = skill.strip().lower()
    return aliases.get(normalized, normalized)


def analyze_skill_gap(candidate_skills: list, target_role: str) -> dict:
    """Compare candidate skills with role requirements."""

    if target_role not in ROLE_SKILLS:
        raise ValueError("Unsupported career role.")

    required_skills = ROLE_SKILLS[target_role]

    candidate_skill_map = {
        normalize_skill(skill): skill
        for skill in candidate_skills
    }

    matched_skills = []
    missing_skills = []

    for required_skill in required_skills:

        normalized_required = normalize_skill(required_skill)

        if normalized_required in candidate_skill_map:
            matched_skills.append(required_skill)
        else:
            missing_skills.append(required_skill)

    total_skills = len(required_skills)

    match_percentage = round(
        (len(matched_skills) / total_skills) * 100
    )

    return {
        "target_role": target_role,
        "total_required_skills": total_skills,
        "matched_skills": matched_skills,
        "missing_skills": missing_skills,
        "match_percentage": match_percentage
    }