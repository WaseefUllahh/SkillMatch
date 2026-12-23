"""Application configuration settings for SkillMatch."""

from pathlib import Path

# Base paths
APP_DIR = Path(__file__).resolve().parent
BACKEND_DIR = APP_DIR.parent
DATA_DIR = BACKEND_DIR / "data"
ARTIFACTS_DIR = BACKEND_DIR / "artifacts"

# Ensure data and artifacts directories exist
DATA_DIR.mkdir(parents=True, exist_ok=True)
ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)

# SQLite database URL
DATABASE_PATH = DATA_DIR / "skillmatch.db"
DATABASE_URL = f"sqlite:///{DATABASE_PATH.as_posix()}"

# CORS allowed origins for local React development server
CORS_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

# API Metadata
API_TITLE = "SkillMatch API"
API_VERSION = "1.0.0"
API_DESCRIPTION = (
    "Real-World Job Matching & Skill Gap Analysis Platform API. "
    "Provides real job listing ingestion, deterministic skill matching, "
    "skill gap analytics, and Google Colab Data Science experiment summaries."
)
