
from app.database.connection import get_connection


def create_tables():
    connection = get_connection()
    cursor = connection.cursor()

    # Users table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            full_name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Resume analysis table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS resume_analyses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            filename TEXT NOT NULL,
            candidate_summary TEXT,
            technical_skills TEXT,
            soft_skills TEXT,
            strengths TEXT,
            improvements TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Skill analysis table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS skill_analyses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            target_role TEXT NOT NULL,
            matched_skills TEXT,
            missing_skills TEXT,
            match_percentage INTEGER,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Learning roadmap table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS learning_roadmaps (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            target_role TEXT NOT NULL,
            roadmap_data TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Mock interview table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS interview_sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            target_role TEXT NOT NULL,
            difficulty TEXT NOT NULL,
            question TEXT NOT NULL,
            answer TEXT,
            score INTEGER,
            feedback TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Add user ownership columns to existing tables.
    # Existing records remain intact with user_id = NULL.
    tables = [
        "resume_analyses",
        "skill_analyses",
        "learning_roadmaps",
        "interview_sessions"
    ]

    for table in tables:
        cursor.execute(f"PRAGMA table_info({table})")
        columns = [row["name"] for row in cursor.fetchall()]

        if "user_id" not in columns:
            cursor.execute(f"""
                ALTER TABLE {table}
                ADD COLUMN user_id INTEGER REFERENCES users(id)
            """)

        cursor.execute(f"""
            CREATE INDEX IF NOT EXISTS idx_{table}_user_id
            ON {table}(user_id)
        """)

    connection.commit()
    connection.close()
