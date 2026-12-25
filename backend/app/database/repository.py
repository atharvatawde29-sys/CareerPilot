
import json

from app.database.connection import get_connection


# -------------------------------
# RESUME ANALYSIS
# -------------------------------

def save_resume_analysis(user_id, filename, analysis):
    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        INSERT INTO resume_analyses (
            user_id, filename, candidate_summary,
            technical_skills, soft_skills,
            strengths, improvements
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (
        user_id,
        filename,
        analysis.get("candidate_summary"),
        json.dumps(analysis.get("technical_skills", [])),
        json.dumps(analysis.get("soft_skills", [])),
        json.dumps(analysis.get("strengths", [])),
        json.dumps(analysis.get("improvements", []))
    ))

    record_id = cursor.lastrowid
    connection.commit()
    connection.close()

    return record_id


def get_resume_analyses(user_id):
    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        SELECT * FROM resume_analyses
        WHERE user_id = ?
        ORDER BY created_at DESC
    """, (user_id,))

    rows = cursor.fetchall()
    connection.close()

    return [
        {
            "id": row["id"],
            "filename": row["filename"],
            "candidate_summary": row["candidate_summary"],
            "technical_skills": json.loads(row["technical_skills"] or "[]"),
            "soft_skills": json.loads(row["soft_skills"] or "[]"),
            "strengths": json.loads(row["strengths"] or "[]"),
            "improvements": json.loads(row["improvements"] or "[]"),
            "created_at": row["created_at"]
        }
        for row in rows
    ]


# -------------------------------
# SKILL GAP ANALYSIS
# -------------------------------

def save_skill_analysis(user_id, result):
    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        INSERT INTO skill_analyses (
            user_id, target_role, matched_skills,
            missing_skills, match_percentage
        )
        VALUES (?, ?, ?, ?, ?)
    """, (
        user_id,
        result.get("target_role"),
        json.dumps(result.get("matched_skills", [])),
        json.dumps(result.get("missing_skills", [])),
        result.get("match_percentage", 0)
    ))

    record_id = cursor.lastrowid
    connection.commit()
    connection.close()

    return record_id


def get_skill_analyses(user_id):
    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        SELECT * FROM skill_analyses
        WHERE user_id = ?
        ORDER BY created_at DESC
    """, (user_id,))

    rows = cursor.fetchall()
    connection.close()

    return [
        {
            "id": row["id"],
            "target_role": row["target_role"],
            "matched_skills": json.loads(row["matched_skills"] or "[]"),
            "missing_skills": json.loads(row["missing_skills"] or "[]"),
            "match_percentage": row["match_percentage"],
            "created_at": row["created_at"]
        }
        for row in rows
    ]


# -------------------------------
# LEARNING ROADMAP
# -------------------------------

def save_learning_roadmap(user_id, target_role, roadmap_data):
    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        INSERT INTO learning_roadmaps (
            user_id, target_role, roadmap_data
        )
        VALUES (?, ?, ?)
    """, (
        user_id,
        target_role,
        json.dumps(roadmap_data)
    ))

    record_id = cursor.lastrowid
    connection.commit()
    connection.close()

    return record_id


def get_learning_roadmaps(user_id):
    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        SELECT * FROM learning_roadmaps
        WHERE user_id = ?
        ORDER BY created_at DESC
    """, (user_id,))

    rows = cursor.fetchall()
    connection.close()

    return [
        {
            "id": row["id"],
            "target_role": row["target_role"],
            "roadmap": json.loads(row["roadmap_data"]),
            "created_at": row["created_at"]
        }
        for row in rows
    ]


# -------------------------------
# MOCK INTERVIEW SESSIONS
# -------------------------------

def save_interview_session(
    user_id,
    target_role,
    difficulty,
    question,
    answer,
    evaluation
):
    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        INSERT INTO interview_sessions (
            user_id, target_role, difficulty,
            question, answer, score, feedback
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (
        user_id,
        target_role,
        difficulty,
        question,
        answer,
        evaluation.get("score"),
        json.dumps(evaluation)
    ))

    session_id = cursor.lastrowid
    connection.commit()
    connection.close()

    return session_id


def get_interview_sessions(user_id):
    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        SELECT * FROM interview_sessions
        WHERE user_id = ?
        ORDER BY created_at DESC
    """, (user_id,))

    rows = cursor.fetchall()
    connection.close()

    return [
        {
            "id": row["id"],
            "target_role": row["target_role"],
            "difficulty": row["difficulty"],
            "question": row["question"],
            "answer": row["answer"],
            "score": row["score"],
            "feedback": (
                json.loads(row["feedback"])
                if row["feedback"]
                else None
            ),
            "created_at": row["created_at"]
        }
        for row in rows
    ]


# -------------------------------
# USER MANAGEMENT
# -------------------------------

def save_user(full_name, email, password_hash):
    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        INSERT INTO users (full_name, email, password_hash)
        VALUES (?, ?, ?)
    """, (full_name, email, password_hash))

    user_id = cursor.lastrowid
    connection.commit()
    connection.close()

    return user_id


def get_user_by_email(email):
    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        SELECT * FROM users WHERE email = ?
    """, (email,))

    row = cursor.fetchone()
    connection.close()

    return dict(row) if row else None


def get_user_by_id(user_id):
    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute("""
        SELECT id, full_name, email, created_at
        FROM users
        WHERE id = ?
    """, (user_id,))

    row = cursor.fetchone()
    connection.close()

    return dict(row) if row else None
