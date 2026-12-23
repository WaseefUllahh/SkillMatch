"""Pydantic schemas for request validation and API responses."""

from datetime import datetime
from typing import Dict, List, Optional

from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    """Response model for backend health and database status checks."""

    status: str
    app_name: str
    version: str
    database_connected: bool
    timestamp: datetime
    table_counts: Dict[str, int]
    message: Optional[str] = None


class SkillOut(BaseModel):
    """Standardized technical skill representation."""

    id: int
    name: str
    category: Optional[str] = None

    class Config:
        from_attributes = True


class JobSummaryOut(BaseModel):
    """Job listing summary for explorer lists and tables."""

    id: int
    external_id: Optional[str] = None
    source: str
    source_url: Optional[str] = None
    title: str
    company_name: str
    location: Optional[str] = None
    category: Optional[str] = None
    employment_type: Optional[str] = None
    is_remote: bool
    experience_level: Optional[str] = None
    salary_min: Optional[float] = None
    salary_max: Optional[float] = None
    salary_currency: Optional[str] = None
    salary_raw: Optional[str] = None
    published_at: Optional[datetime] = None
    collected_at: datetime
    skills: List[str] = []


class JobDetailOut(JobSummaryOut):
    """Full job listing detail including preserved original description."""

    description_raw: str


class PaginatedJobsOut(BaseModel):
    """Paginated list of jobs with total count."""

    total: int
    page: int
    page_size: int
    items: List[JobSummaryOut]


class SourceRefreshSummary(BaseModel):
    """Per-source result of a manual job refresh."""

    source: str
    status: str
    jobs_fetched: int
    jobs_inserted: int
    duplicates_skipped: int
    error_message: Optional[str] = None


class RefreshJobsResponse(BaseModel):
    """Overall result of POST /api/jobs/refresh."""

    total_fetched: int
    total_inserted: int
    total_duplicates_skipped: int
    total_jobs_in_db: int
    sources: List[SourceRefreshSummary]


class CollectionLogOut(BaseModel):
    """Historical data collection log entry."""

    id: int
    source: str
    status: str
    jobs_fetched: int
    jobs_inserted: int
    duplicates_skipped: int
    error_message: Optional[str] = None
    started_at: datetime
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# =====================================================================
# Candidate Profile & Skill Schemas (Phase 4)
# =====================================================================

class ProfileCreate(BaseModel):
    """Payload to create a new candidate profile."""

    full_name: str = Field(..., min_length=1, max_length=200)
    education: Optional[str] = Field(default=None, max_length=255)
    experience_level: Optional[str] = Field(default=None, max_length=100)
    target_category: Optional[str] = Field(default=None, max_length=120)
    skill_ids: List[int] = Field(default_factory=list)


class ProfileUpdate(BaseModel):
    """Payload to update an existing candidate profile."""

    full_name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    education: Optional[str] = Field(default=None, max_length=255)
    experience_level: Optional[str] = Field(default=None, max_length=100)
    target_category: Optional[str] = Field(default=None, max_length=120)


class ProfileAddSkillsRequest(BaseModel):
    """Payload to add one or more skills to a candidate profile."""

    skill_ids: List[int] = Field(default_factory=list)
    skill_names: List[str] = Field(default_factory=list)


class ProfileOut(BaseModel):
    """Candidate profile with associated technical skills."""

    id: int
    full_name: str
    education: Optional[str] = None
    experience_level: Optional[str] = None
    target_category: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    skills: List[SkillOut] = []


# =====================================================================
# Job Matching & Skill Gap Schemas (Phase 4)
# =====================================================================

class JobMatchOut(BaseModel):
    """Transparent deterministic skill match result for a single job."""

    job_id: int
    title: str
    company_name: str
    location: Optional[str] = None
    category: Optional[str] = None
    employment_type: Optional[str] = None
    is_remote: bool
    source: str
    source_url: Optional[str] = None
    published_at: Optional[datetime] = None
    is_matchable: bool
    match_percentage: Optional[float] = None
    matched_skills: List[str] = []
    missing_skills: List[str] = []
    matched_count: int = 0
    missing_count: int = 0
    total_required_skills: int = 0


class MatchListResponse(BaseModel):
    """Ranked list of job matches for a candidate profile."""

    profile_id: int
    profile_name: str
    candidate_skill_count: int
    total_matched_jobs: int
    unmatchable_jobs_excluded: int
    formula_note: str
    items: List[JobMatchOut]


class SkillDemandItem(BaseModel):
    """Demand frequency of a skill within a job category."""

    skill_name: str
    skill_category: Optional[str] = None
    demand_count: int
    demand_pct: float
    candidate_has: bool


class SkillGapResponse(BaseModel):
    """Skill gap analysis comparing a candidate profile against a target job category."""

    profile_id: int
    profile_name: str
    selected_category: str
    jobs_analyzed: int
    jobs_with_skills: int
    candidate_skills_in_demand: List[SkillDemandItem]
    missing_skills_ranked: List[SkillDemandItem]
    average_match_pct: float
    top_recommendations: List[str]
