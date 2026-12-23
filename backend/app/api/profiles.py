"""Candidate profiles and standardized skills catalog endpoints."""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.database.connection import get_db
from app.models.db_models import CandidateProfile, CandidateSkill, Skill
from app.models.schemas import (
    ProfileAddSkillsRequest,
    ProfileCreate,
    ProfileOut,
    ProfileUpdate,
    SkillOut,
)
from app.services.ingestion_service import ensure_skills_seeded

router = APIRouter(prefix="/api", tags=["Profiles & Skills"])


def _serialize_profile(profile: CandidateProfile) -> ProfileOut:
    skills = sorted(
        [
            SkillOut(id=cs.skill.id, name=cs.skill.name, category=cs.skill.category)
            for cs in profile.candidate_skills
            if cs.skill
        ],
        key=lambda s: s.name.lower(),
    )
    return ProfileOut(
        id=profile.id,
        full_name=profile.full_name,
        education=profile.education,
        experience_level=profile.experience_level,
        target_category=profile.target_category,
        created_at=profile.created_at,
        updated_at=profile.updated_at,
        skills=skills,
    )


def _get_profile_or_404(db: Session, profile_id: int) -> CandidateProfile:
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


@router.get("/skills", response_model=List[SkillOut])
def list_skills(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    """Return all standardized technical skills from the dictionary."""
    ensure_skills_seeded(db)
    query = db.query(Skill)
    if search and search.strip():
        query = query.filter(Skill.name.ilike(f"%{search.strip()}%"))
    if category:
        query = query.filter(Skill.category == category)
    return query.order_by(Skill.category, Skill.name).all()


@router.get("/profiles", response_model=List[ProfileOut])
def list_profiles(db: Session = Depends(get_db)):
    """List all saved candidate profiles."""
    profiles = (
        db.query(CandidateProfile)
        .options(
            joinedload(CandidateProfile.candidate_skills).joinedload(
                CandidateSkill.skill
            )
        )
        .order_by(CandidateProfile.updated_at.desc())
        .all()
    )
    return [_serialize_profile(p) for p in profiles]


@router.post("/profiles", response_model=ProfileOut, status_code=status.HTTP_201_CREATED)
def create_profile(payload: ProfileCreate, db: Session = Depends(get_db)):
    """Create a new candidate profile with optional initial skills."""
    ensure_skills_seeded(db)
    profile = CandidateProfile(
        full_name=payload.full_name.strip(),
        education=payload.education.strip() if payload.education else None,
        experience_level=payload.experience_level.strip()
        if payload.experience_level
        else None,
        target_category=payload.target_category.strip()
        if payload.target_category
        else None,
    )
    db.add(profile)
    db.flush()

    if payload.skill_ids:
        valid_skills = db.query(Skill).filter(Skill.id.in_(payload.skill_ids)).all()
        for skill in valid_skills:
            db.add(CandidateSkill(profile_id=profile.id, skill_id=skill.id))

    db.commit()
    return _serialize_profile(_get_profile_or_404(db, profile.id))


@router.get("/profiles/{profile_id}", response_model=ProfileOut)
def get_profile(profile_id: int, db: Session = Depends(get_db)):
    """Retrieve a candidate profile and its technical skills."""
    return _serialize_profile(_get_profile_or_404(db, profile_id))


@router.put("/profiles/{profile_id}", response_model=ProfileOut)
def update_profile(
    profile_id: int, payload: ProfileUpdate, db: Session = Depends(get_db)
):
    """Update a candidate profile's personal/education/experience fields."""
    profile = _get_profile_or_404(db, profile_id)
    if payload.full_name is not None:
        profile.full_name = payload.full_name.strip()
    if payload.education is not None:
        profile.education = payload.education.strip() or None
    if payload.experience_level is not None:
        profile.experience_level = payload.experience_level.strip() or None
    if payload.target_category is not None:
        profile.target_category = payload.target_category.strip() or None

    db.commit()
    return _serialize_profile(_get_profile_or_404(db, profile_id))


@router.post("/profiles/{profile_id}/skills", response_model=ProfileOut)
def add_profile_skills(
    profile_id: int,
    payload: ProfileAddSkillsRequest,
    db: Session = Depends(get_db),
):
    """Add one or more standardized skills to a candidate profile."""
    profile = _get_profile_or_404(db, profile_id)
    existing_skill_ids = {cs.skill_id for cs in profile.candidate_skills}

    skills_to_add = []
    if payload.skill_ids:
        skills_to_add.extend(
            db.query(Skill).filter(Skill.id.in_(payload.skill_ids)).all()
        )
    if payload.skill_names:
        lower_names = [n.strip().lower() for n in payload.skill_names if n.strip()]
        all_skills = db.query(Skill).all()
        for s in all_skills:
            if s.name.lower() in lower_names:
                skills_to_add.append(s)

    seen = set()
    for skill in skills_to_add:
        if skill.id not in existing_skill_ids and skill.id not in seen:
            db.add(CandidateSkill(profile_id=profile.id, skill_id=skill.id))
            seen.add(skill.id)

    db.commit()
    return _serialize_profile(_get_profile_or_404(db, profile_id))


@router.delete("/profiles/{profile_id}/skills/{skill_id}", response_model=ProfileOut)
def remove_profile_skill(
    profile_id: int, skill_id: int, db: Session = Depends(get_db)
):
    """Remove a technical skill from a candidate profile."""
    _get_profile_or_404(db, profile_id)
    link = (
        db.query(CandidateSkill)
        .filter(
            CandidateSkill.profile_id == profile_id,
            CandidateSkill.skill_id == skill_id,
        )
        .first()
    )
    if not link:
        raise HTTPException(
            status_code=404, detail="Skill not found on this candidate profile."
        )
    db.delete(link)
    db.commit()
    return _serialize_profile(_get_profile_or_404(db, profile_id))
