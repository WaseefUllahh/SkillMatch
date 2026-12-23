"""Health check and system status endpoints."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.config import API_TITLE, API_VERSION
from app.database.connection import get_db
from app.models.db_models import (
    CandidateProfile,
    CollectionLog,
    Company,
    Job,
    Skill,
)
from app.models.schemas import HealthResponse

router = APIRouter(prefix="/api", tags=["System"])


@router.get("/health", response_model=HealthResponse)
def health_check(db: Session = Depends(get_db)):
    """Verify API availability and SQLite database connectivity."""
    table_counts = {
        "jobs": db.query(Job).count(),
        "companies": db.query(Company).count(),
        "skills": db.query(Skill).count(),
        "candidate_profiles": db.query(CandidateProfile).count(),
        "collection_logs": db.query(CollectionLog).count(),
    }

    return HealthResponse(
        status="ok",
        app_name=API_TITLE,
        version=API_VERSION,
        database_connected=True,
        timestamp=datetime.now(timezone.utc),
        table_counts=table_counts,
        message="SkillMatch backend is running and connected to SQLite.",
    )
