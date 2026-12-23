"""Database initialization script for SkillMatch.

Creates all SQLite tables defined in SQLAlchemy models.
Does NOT insert fabricated job listings.
"""

from app.database.connection import Base, engine
from app.models import db_models  # noqa: F401 - ensures all models are registered with Base


def init_database():
    """Create all database tables if they do not already exist."""
    Base.metadata.create_all(bind=engine)


if __name__ == "__main__":
    init_database()
    print("SkillMatch SQLite database initialized successfully.")
