JOB_LISTINGS = [
    {
        "id": 1,
        "title": "Python Developer Intern",
        "company": "TechNova",
        "location": "Remote",
        "job_type": "Internship",
        "required_skills": [
            "Python",
            "SQL",
            "Git",
            "REST APIs",
            "Testing"
        ],
        "description": "Work on Python applications and backend APIs."
    },
    {
        "id": 2,
        "title": "Frontend Developer Intern",
        "company": "WebWorks",
        "location": "Hybrid",
        "job_type": "Internship",
        "required_skills": [
            "HTML",
            "CSS",
            "JavaScript",
            "React",
            "Responsive Design"
        ],
        "description": "Build responsive and interactive web interfaces."
    },
    {
        "id": 3,
        "title": "Data Analyst Intern",
        "company": "DataSphere",
        "location": "Remote",
        "job_type": "Internship",
        "required_skills": [
            "Python",
            "SQL",
            "Excel",
            "Statistics",
            "Pandas"
        ],
        "description": "Analyze datasets and generate useful insights."
    },
    {
        "id": 4,
        "title": "Machine Learning Intern",
        "company": "AI Labs",
        "location": "On-site",
        "job_type": "Internship",
        "required_skills": [
            "Python",
            "Statistics",
            "Machine Learning",
            "NumPy",
            "Pandas"
        ],
        "description": "Assist with machine learning experiments and models."
    },
    {
        "id": 5,
        "title": "Backend Developer Intern",
        "company": "CloudCore",
        "location": "Hybrid",
        "job_type": "Internship",
        "required_skills": [
            "Python",
            "FastAPI",
            "SQL",
            "REST APIs",
            "Git",
            "Authentication"
        ],
        "description": "Develop backend services and REST APIs."
    }
]
def normalize_skill(skill: str) -> str:
    aliases = {
        "js": "javascript",
        "html5": "html",
        "css3": "css",
        "oop": "object-oriented programming",
        "sklearn": "scikit-learn",
        "powerbi": "power bi"
    }

    normalized = skill.strip().lower()
    return aliases.get(normalized, normalized)


def calculate_job_match(candidate_skills: list[str]) -> list[dict]:

    candidate_skill_set = {
        normalize_skill(skill)
        for skill in candidate_skills
    }

    matched_jobs = []

    for job in JOB_LISTINGS:

        required_skills = job["required_skills"]

        matched_skills = []
        missing_skills = []

        for skill in required_skills:

            if normalize_skill(skill) in candidate_skill_set:
                matched_skills.append(skill)
            else:
                missing_skills.append(skill)

        total_required = len(required_skills)

        match_percentage = round(
            (len(matched_skills) / total_required) * 100
        )

        matched_jobs.append({
            "id": job["id"],
            "title": job["title"],
            "company": job["company"],
            "location": job["location"],
            "job_type": job["job_type"],
            "description": job["description"],
            "match_percentage": match_percentage,
            "matched_skills": matched_skills,
            "missing_skills": missing_skills
        })

    matched_jobs.sort(
        key=lambda job: job["match_percentage"],
        reverse=True
    )

    return matched_jobs