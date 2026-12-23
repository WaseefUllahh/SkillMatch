"""Deterministic job matching endpoints."""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from app.database.connection import get_db
from app.matching.engine import compute_skill_match
from app.models.db_models import CandidateProfile, CandidateSkill, Job, JobSkill
from app.models.schemas import JobMatchOut, MatchListResponse

router = APIRouter(prefix="/api/matching", tags=["Job Matching"])

FORMULA_NOTE = (
    "Skill Match Percentage = (Matched Required Skills / Total Required Skills) × 100. "
    "This score measures required skill overlap only and does NOT represent hiring probability."
)


def _load_profile(db: Session, profile_id: int) -> CandidateProfile:
    profile = (
        db.query(CandidateProfile)
        .options(
            joinedload(CandidateProfile.candidate_skills).joinedload(
                CandidateSkill.skill
            )
        )
        .filter(CandidateProfile.id == profile_id)
        .first()
    )
    if not profile:
        raise HTTPException(status_code=404, detail="Candidate profile not found.")
    return profile


def _build_job_match(job: Job, candidate_skills: set) -> JobMatchOut:
    req_skills = [js.skill.name for js in job.job_skills if js.skill]
    result = compute_skill_match(candidate_skills, req_skills)
    return JobMatchOut(
        job_id=job.id,
        title=job.title,
        company_name=job.company.name if job.company else "Unknown",
        location=job.location,
        category=job.category,
        employment_type=job.employment_type,
        is_remote=job.is_remote,
        source=job.source,
        source_url=job.source_url,
        published_at=job.published_at,
        **result,
    )


@router.get("/{profile_id}", response_model=MatchListResponse)
def get_job_matches(
    profile_id: int,
    category: Optional[str] = Query(default=None),
    location: Optional[str] = Query(default=None),
    remote: Optional[bool] = Query(default=None),
    employment_type: Optional[str] = Query(default=None),
    min_match: float = Query(default=0.0, ge=0.0, le=100.0),
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    """Rank available jobs for a candidate profile using the deterministic match formula."""
    profile = _load_profile(db, profile_id)
    candidate_skills = {cs.skill.name for cs in profile.candidate_skills if cs.skill}

    query = db.query(Job).options(
        joinedload(Job.company),
        joinedload(Job.job_skills).joinedload(JobSkill.skill),
    )

    if category:
        query = query.filter(Job.category == category)
    if location:
        query = query.filter(Job.location.ilike(f"%{location}%"))
    if remote is not None:
        query = query.filter(Job.is_remote == remote)
    if employment_type:
        query = query.filter(Job.employment_type == employment_type)

    jobs = query.all()

    matchable_results = []
    unmatchable_excluded = 0

    for job in jobs:
        match_item = _build_job_match(job, candidate_skills)
        if not match_item.is_matchable:
            unmatchable_excluded += 1
            continue
        if (match_item.match_percentage or 0.0) >= min_match:
            matchable_results.append(match_item)

    # Sort by highest match %, then by highest matched skill count, then newest
    matchable_results.sort(
        key=lambda m: (
            m.match_percentage if m.match_percentage is not None else -1.0,
            m.matched_count,
            -m.missing_count,
        ),
        reverse=True,
    )

    return MatchListResponse(
        profile_id=profile.id,
        profile_name=profile.full_name,
        candidate_skill_count=len(candidate_skills),
        total_matched_jobs=len(matchable_results),
        unmatchable_jobs_excluded=unmatchable_excluded,
        formula_note=FORMULA_NOTE,
        items=matchable_results[:limit],
    )


@router.get("/{profile_id}/{job_id}", response_model=JobMatchOut)
def get_single_job_match(
    profile_id: int, job_id: int, db: Session = Depends(get_db)
):
    """Compute transparent skill match details for one specific job."""
    profile = _load_profile(db, profile_id)
    candidate_skills = {cs.skill.name for cs in profile.candidate_skills if cs.skill}

    job = (
        db.query(Job)
        .options(
            joinedload(Job.company),
            joinedload(Job.job_skills).joinedload(JobSkill.skill),
        )
        .filter(Job.id == job_id)
        .first()
    )
    if not job:
        raise HTTPException(status_code=404, detail="Job listing not found.")

    return _build_job_match(job, candidate_skills)
