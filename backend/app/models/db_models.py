"""SQLAlchemy ORM models for the SkillMatch relational database."""

from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from app.database.connection import Base


def _utcnow():
    """Return current naive UTC datetime for SQLite compatibility."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


class Company(Base):
    """Companies that publish job listings."""

    __tablename__ = "companies"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), unique=True, nullable=False, index=True)
    website = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=_utcnow, nullable=False)

    jobs = relationship("Job", back_populates="company", cascade="all, delete-orphan")


class Job(Base):
    """Real-world job listings collected from public job APIs."""

    __tablename__ = "jobs"

    id = Column(Integer, primary_key=True, index=True)
    external_id = Column(String(255), nullable=True, index=True)
    source = Column(String(100), nullable=False, index=True)
    source_url = Column(String(1000), nullable=True)

    title = Column(String(300), nullable=False, index=True)
    company_id = Column(Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False, index=True)
    location = Column(String(255), nullable=True, index=True)
    category = Column(String(120), nullable=True, index=True)
    employment_type = Column(String(100), nullable=True)
    is_remote = Column(Boolean, default=False, nullable=False, index=True)

    description_raw = Column(Text, nullable=False)
    description_clean = Column(Text, nullable=True)
    experience_level = Column(String(100), nullable=True)

    salary_min = Column(Float, nullable=True)
    salary_max = Column(Float, nullable=True)
    salary_currency = Column(String(20), nullable=True)
    salary_raw = Column(String(255), nullable=True)

    published_at = Column(DateTime, nullable=True)
    collected_at = Column(DateTime, default=_utcnow, nullable=False)
    dedup_hash = Column(String(64), unique=True, nullable=False, index=True)

    company = relationship("Company", back_populates="jobs")
    job_skills = relationship("JobSkill", back_populates="job", cascade="all, delete-orphan")
    saved_by = relationship("SavedJob", back_populates="job", cascade="all, delete-orphan")


class Skill(Base):
    """Standardized technical skills dictionary."""

    __tablename__ = "skills"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), unique=True, nullable=False, index=True)
    category = Column(String(100), nullable=True, index=True)

    job_skills = relationship("JobSkill", back_populates="skill", cascade="all, delete-orphan")
    candidate_skills = relationship("CandidateSkill", back_populates="skill", cascade="all, delete-orphan")


class JobSkill(Base):
    """Many-to-many join table between jobs and extracted technical skills."""

    __tablename__ = "job_skills"
    __table_args__ = (UniqueConstraint("job_id", "skill_id", name="uq_job_skill"),)

    id = Column(Integer, primary_key=True, index=True)
    job_id = Column(Integer, ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False, index=True)
    skill_id = Column(Integer, ForeignKey("skills.id", ondelete="CASCADE"), nullable=False, index=True)

    job = relationship("Job", back_populates="job_skills")
    skill = relationship("Skill", back_populates="job_skills")


class CandidateProfile(Base):
    """User / student skill profile for job matching and skill gap analysis."""

    __tablename__ = "candidate_profiles"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(200), nullable=False)
    education = Column(String(255), nullable=True)
    experience_level = Column(String(100), nullable=True)
    target_category = Column(String(120), nullable=True)
    created_at = Column(DateTime, default=_utcnow, nullable=False)
    updated_at = Column(DateTime, default=_utcnow, onupdate=_utcnow, nullable=False)

    candidate_skills = relationship("CandidateSkill", back_populates="profile", cascade="all, delete-orphan")
    saved_jobs = relationship("SavedJob", back_populates="profile", cascade="all, delete-orphan")


class CandidateSkill(Base):
    """Many-to-many join table between candidate profiles and skills."""

    __tablename__ = "candidate_skills"
    __table_args__ = (UniqueConstraint("profile_id", "skill_id", name="uq_candidate_skill"),)

    id = Column(Integer, primary_key=True, index=True)
    profile_id = Column(Integer, ForeignKey("candidate_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    skill_id = Column(Integer, ForeignKey("skills.id", ondelete="CASCADE"), nullable=False, index=True)

    profile = relationship("CandidateProfile", back_populates="candidate_skills")
    skill = relationship("Skill", back_populates="candidate_skills")


class SavedJob(Base):
    """Jobs bookmarked by a candidate profile."""

    __tablename__ = "saved_jobs"
    __table_args__ = (UniqueConstraint("profile_id", "job_id", name="uq_saved_job"),)

    id = Column(Integer, primary_key=True, index=True)
    profile_id = Column(Integer, ForeignKey("candidate_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    job_id = Column(Integer, ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False, index=True)
    saved_at = Column(DateTime, default=_utcnow, nullable=False)

    profile = relationship("CandidateProfile", back_populates="saved_jobs")
    job = relationship("Job", back_populates="saved_by")


class CollectionLog(Base):
    """Audit log of every data collection run per public job API source."""

    __tablename__ = "collection_logs"

    id = Column(Integer, primary_key=True, index=True)
    source = Column(String(100), nullable=False, index=True)
    status = Column(String(50), nullable=False)  # success | partial | failed
    jobs_fetched = Column(Integer, default=0, nullable=False)
    jobs_inserted = Column(Integer, default=0, nullable=False)
    duplicates_skipped = Column(Integer, default=0, nullable=False)
    error_message = Column(Text, nullable=True)
    started_at = Column(DateTime, default=_utcnow, nullable=False)
    completed_at = Column(DateTime, nullable=True)
