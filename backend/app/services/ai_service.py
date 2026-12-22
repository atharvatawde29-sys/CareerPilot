
from groq import Groq
from app.config import GROQ_API_KEY

MODEL_NAME = "openai/gpt-oss-120b"


def generate_career_response(message: str) -> str:

    if not GROQ_API_KEY:
        raise RuntimeError(
            "GROQ_API_KEY is missing. Check your .env file."
        )

    client = Groq(api_key=GROQ_API_KEY)

    completion = client.chat.completions.create(
        model=MODEL_NAME,
        messages=[
            {
                "role": "system",
                "content": (
                    "You are CareerPilot, an intelligent and practical "
                    "career assistant for college students. "
                    "Give clear, helpful and actionable career guidance. "
                    "Use simple language. Be honest and never invent "
                    "job openings, qualifications or facts."
                )
            },
            {
                "role": "user",
                "content": message
            }
        ],
        temperature=0.6,
        max_completion_tokens=1024
    )

    return completion.choices[0].message.content or ""
