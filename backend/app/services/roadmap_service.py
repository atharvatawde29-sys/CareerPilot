import json
from groq import Groq
from app.config import GROQ_API_KEY

MODEL_NAME = "openai/gpt-oss-120b"


def generate_learning_roadmap(
    target_role: str,
    missing_skills: list[str]
) -> dict:

    if not GROQ_API_KEY:
        raise RuntimeError(
            "GROQ_API_KEY is missing. Check your .env file."
        )

    if not missing_skills:
        return {
            "target_role": target_role,
            "overview": "Your resume already covers the selected role's listed skills.",
            "estimated_duration": "2 weeks",
            "roadmap": [
                {
                    "week": 1,
                    "title": "Strengthen existing skills",
                    "focus": "Revise and practise your current skills.",
                    "topics": ["Review core concepts", "Solve practical exercises"],
                    "practical_task": "Build a small project using your existing skills."
                },
                {
                    "week": 2,
                    "title": "Build a portfolio project",
                    "focus": "Demonstrate your skills through practical work.",
                    "topics": ["Project planning", "Testing", "Documentation"],
                    "practical_task": "Complete and document a portfolio project."
                }
            ]
        }

    client = Groq(api_key=GROQ_API_KEY)

    system_prompt = """
    You are CareerPilot, an expert career learning advisor.

    Create a realistic and beginner-friendly learning roadmap.

    Rules:
    - Focus on the missing skills provided by the user.
    - Prioritize foundational skills before advanced skills.
    - Do not assume the candidate already knows missing skills.
    - Include practical learning activities.
    - Recommend achievable projects.
    - Do not invent course links or certifications.
    - Use simple and clear language.
    - Return ONLY valid JSON.

    Use exactly this JSON structure:

    {
        "target_role": "Selected career role",
        "overview": "Short roadmap explanation",
        "estimated_duration": "Estimated duration",
        "roadmap": [
            {
                "week": 1,
                "title": "Week title",
                "focus": "Main learning objective",
                "topics": ["Topic 1", "Topic 2"],
                "practical_task": "Practical assignment"
            }
        ]
    }
    """

    user_prompt = f"""
    Target career role: {target_role}

    Missing skills:
    {json.dumps(missing_skills)}

    Create a personalized learning roadmap.
    """

    completion = client.chat.completions.create(
        model=MODEL_NAME,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ],
        response_format={"type": "json_object"},
        reasoning_format="hidden",
        temperature=0.4,
        max_completion_tokens=2500
    )

    result = completion.choices[0].message.content

    if not result:
        raise ValueError("AI returned an empty roadmap.")

    roadmap = json.loads(result)

    if not isinstance(roadmap.get("roadmap"), list):
        raise ValueError("AI returned an invalid roadmap structure.")

    return roadmap