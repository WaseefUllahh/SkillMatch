"""Jobs API router: listing, filtering, detail view, and manual refresh."""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import desc, func, or_
from sqlalchemy.orm import Session, joinedload

from app.database.connection import get_db
from app.models.db_models import CollectionLog, Company, Job, JobSkill, Skill
from app.models.schemas import (
    CollectionLogOut,
    JobDetailOut,
    JobSummaryOut,
    PaginatedJobsOut,
    RefreshJobsResponse,
)
from app.services.ingestion_service import run_job_collection

router = APIRouter(prefix="/api/jobs", tags=["Jobs"])


def _serialize_job_summary(job: Job) -> JobSummaryOut:
    skills = sorted([js.skill.name for js in job.job_skills if js.skill])
    return JobSummaryOut(
        id=job.id,
        external_id=job.external_id,
        source=job.source,
        source_url=job.source_url,
        title=job.title,
        company_name=job.company.name if job.company else "Unknown",
        location=job.location,
        category=job.category,
        employment_type=job.employment_type,
        is_remote=job.is_remote,
        experience_level=job.experience_level,
        salary_min=job.salary_min,
        salary_max=job.salary_max,
        salary_currency=job.salary_currency,
        salary_raw=job.salary_raw,
        published_at=job.published_at,
        collected_at=job.collected_at,
        skills=skills,
    )


@router.get("", response_model=PaginatedJobsOut)
def list_jobs(
    search: Optional[str] = Query(default=None, description="Search title, company, or skill"),
    category: Optional[str] = Query(default=None),
    location: Optional[str] = Query(default=None),
    remote: Optional[bool] = Query(default=None),
    employment_type: Optional[str] = Query(default=None),
    source: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """List collected real job listings with search, filters, and pagination."""
    query = (
        db.query(Job)
        .join(Company, Job.company_id == Company.id)
        .options(joinedload(Job.company), joinedload(Job.job_skills).joinedload(JobSkill.skill))
    )

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Job.title.ilike(term),
                Company.name.ilike(term),
                Job.location.ilike(term),
                Job.description_clean.ilike(term),
            )
        )

    if category:
        query = query.filter(Job.category == category)
    if location:
        query = query.filter(Job.location.ilike(f"%{location}%"))
    if remote is not None:
        query = query.filter(Job.is_remote == remote)
    if employment_type:
        query = query.filter(Job.employment_type == employment_type)
    if source:
        query = query.filter(Job.source == source)

    total = query.count()
    jobs = (
        query.order_by(desc(Job.published_at), desc(Job.collected_at))
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    return PaginatedJobsOut(
        total=total,
        page=page,
        page_size=page_size,
        items=[_serialize_job_summary(j) for j in jobs],
    )


@router.get("/categories", response_model=List[str])
def get_job_categories(db: Session = Depends(get_db)):
    """Return distinct job categories present in the database."""
    rows = (
        db.query(Job.category)
        .filter(Job.category.isnot(None))
        .distinct()
        .order_by(Job.category)
        .all()
    )
    return [r[0] for r in rows]


@router.get("/locations", response_model=List[str])
def get_job_locations(
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    """Return most frequent job locations present in the database."""
    rows = (
        db.query(Job.location, func.count(Job.id).label("cnt"))
        .filter(Job.location.isnot(None))
        .group_by(Job.location)
        .order_by(desc("cnt"))
        .limit(limit)
        .all()
    )
    return [r[0] for r in rows if r[0]]


@router.get("/collection-logs", response_model=List[CollectionLogOut])
def get_collection_logs(
    limit: int = Query(default=25, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """Return recent data collection audit logs."""
    return (
        db.query(CollectionLog)
        .order_by(desc(CollectionLog.started_at))
        .limit(limit)
        .all()
    )


@router.post("/refresh", response_model=RefreshJobsResponse)
def refresh_jobs(
    sources: Optional[List[str]] = Query(default=None),
    db: Session = Depends(get_db),
):
    """Manually trigger real-world job collection from public job APIs."""
    result = run_job_collection(db, sources=sources)
    return RefreshJobsResponse(**result)


@router.get("/{job_id}", response_model=JobDetailOut)
def get_job_detail(job_id: int, db: Session = Depends(get_db)):
    """Fetch full details for a single job listing."""
    job = (
        db.query(Job)
        .options(joinedload(Job.company), joinedload(Job.job_skills).joinedload(JobSkill.skill))
        .filter(Job.id == job_id)
        .first()
    )
    if not job:
        raise HTTPException(status_code=404, detail="Job listing not found.")

    summary = _serialize_job_summary(job)
    return JobDetailOut(**summary.model_dump(), description_raw=job.description_raw)
