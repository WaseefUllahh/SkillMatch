"""Analytics, Dashboard, Market Insights, and Skill Gap Analysis endpoints."""

from collections import Counter
from typing import Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import desc, func
from sqlalchemy.orm import Session, joinedload

from app.database.connection import get_db
from app.matching.engine import compute_skill_match
from app.models.db_models import (
    CandidateProfile,
    CandidateSkill,
    Company,
    Job,
    JobSkill,
    Skill,
)
from app.models.schemas import SkillDemandItem, SkillGapResponse

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])


def _top_skills_query(db: Session, limit: int = 15) -> List[Dict[str, object]]:
    total_jobs_with_skills = (
        db.query(func.count(func.distinct(JobSkill.job_id))).scalar() or 1
    )
    rows = (
        db.query(Skill.name, Skill.category, func.count(JobSkill.job_id).label("cnt"))
        .join(JobSkill, Skill.id == JobSkill.skill_id)
        .group_by(Skill.id, Skill.name, Skill.category)
        .order_by(desc("cnt"))
        .limit(limit)
        .all()
    )
    return [
        {
            "skill": name,
            "category": cat,
            "count": int(cnt),
            "pct_of_jobs": round((cnt / total_jobs_with_skills) * 100.0, 1),
        }
        for name, cat, cnt in rows
    ]


def _category_distribution(db: Session) -> List[Dict[str, object]]:
    rows = (
        db.query(
            Job.category,
            func.count(Job.id).label("cnt"),
        )
        .filter(Job.category.isnot(None))
        .group_by(Job.category)
        .order_by(desc("cnt"))
        .all()
    )
    return [{"category": cat, "count": int(cnt)} for cat, cnt in rows]


def _location_distribution(db: Session, limit: int = 10) -> List[Dict[str, object]]:
    rows = (
        db.query(Job.location, func.count(Job.id).label("cnt"))
        .filter(Job.location.isnot(None))
        .group_by(Job.location)
        .order_by(desc("cnt"))
        .limit(limit)
        .all()
    )
    return [{"location": loc, "count": int(cnt)} for loc, cnt in rows if loc]


@router.get("/dashboard")
def get_dashboard_analytics(db: Session = Depends(get_db)):
    """Return live dashboard KPIs, charts, and latest collected job listings."""
    total_jobs = db.query(Job).count()
    total_companies = db.query(Company).count()
    unique_extracted_skills = (
        db.query(func.count(func.distinct(JobSkill.skill_id))).scalar() or 0
    )
    remote_jobs = db.query(Job).filter(Job.is_remote.is_(True)).count()
    remote_pct = round((remote_jobs / total_jobs) * 100.0, 1) if total_jobs > 0 else 0.0

    latest_jobs_rows = (
        db.query(Job)
        .options(
            joinedload(Job.company),
            joinedload(Job.job_skills).joinedload(JobSkill.skill),
        )
        .order_by(desc(Job.published_at), desc(Job.collected_at))
        .limit(6)
        .all()
    )
    latest_jobs = [
        {
            "id": j.id,
            "title": j.title,
            "company_name": j.company.name if j.company else "Unknown",
            "location": j.location,
            "category": j.category,
            "is_remote": j.is_remote,
            "source": j.source,
            "source_url": j.source_url,
            "published_at": j.published_at.isoformat() if j.published_at else None,
            "skills": sorted([js.skill.name for js in j.job_skills if js.skill])[:6],
        }
        for j in latest_jobs_rows
    ]

    return {
        "kpis": {
            "total_jobs": total_jobs,
            "total_companies": total_companies,
            "extracted_skills_count": int(unique_extracted_skills),
            "remote_jobs": remote_jobs,
            "remote_pct": remote_pct,
        },
        "top_skills": _top_skills_query(db, limit=10),
        "categories": _category_distribution(db),
        "locations": _location_distribution(db, limit=8),
        "latest_jobs": latest_jobs,
    }


@router.get("/skills")
def get_skills_analytics(
    limit: int = Query(default=25, ge=1, le=100), db: Session = Depends(get_db)
):
    """Return most in-demand technical skills across all collected jobs."""
    return _top_skills_query(db, limit=limit)


@router.get("/categories")
def get_categories_analytics(db: Session = Depends(get_db)):
    """Return job counts per technical category."""
    return _category_distribution(db)


@router.get("/locations")
def get_locations_analytics(
    limit: int = Query(default=15, ge=1, le=50), db: Session = Depends(get_db)
):
    """Return job counts for top locations."""
    return _location_distribution(db, limit=limit)


@router.get("/market-insights")
def get_market_insights(db: Session = Depends(get_db)):
    """Return full market insights payload for interactive visualizations."""
    total_jobs = db.query(Job).count()
    remote_jobs = db.query(Job).filter(Job.is_remote.is_(True)).count()
    onsite_jobs = max(0, total_jobs - remote_jobs)
    remote_pct = round((remote_jobs / total_jobs) * 100.0, 1) if total_jobs > 0 else 0.0

    # Top companies
    company_rows = (
        db.query(Company.name, func.count(Job.id).label("cnt"))
        .join(Job, Company.id == Job.company_id)
        .group_by(Company.id, Company.name)
        .order_by(desc("cnt"))
        .limit(12)
        .all()
    )
    top_companies = [{"company": name, "count": int(cnt)} for name, cnt in company_rows]

    # Experience level distribution (explicitly available records)
    exp_rows = (
        db.query(Job.experience_level, func.count(Job.id).label("cnt"))
        .filter(Job.experience_level.isnot(None))
        .group_by(Job.experience_level)
        .order_by(desc("cnt"))
        .all()
    )
    experience_distribution = [
        {"level": lvl, "count": int(cnt)} for lvl, cnt in exp_rows
    ]

    # Employment type distribution
    emp_rows = (
        db.query(Job.employment_type, func.count(Job.id).label("cnt"))
        .filter(Job.employment_type.isnot(None))
        .group_by(Job.employment_type)
        .order_by(desc("cnt"))
        .all()
    )
    employment_distribution = [
        {"type": emp, "count": int(cnt)} for emp, cnt in emp_rows
    ]

    # Valid-only salary analysis (never fabricate missing salaries)
    sal_jobs = (
        db.query(Job.salary_min, Job.salary_max, Job.salary_currency)
        .filter(Job.salary_min.isnot(None), Job.salary_max.isnot(None))
        .all()
    )
    valid_mids = sorted(
        [
            (s_min + s_max) / 2.0
            for s_min, s_max, _curr in sal_jobs
            if 20000 <= ((s_min + s_max) / 2.0) <= 500000
        ]
    )
    currency_counts = Counter(
        curr or "Unspecified"
        for s_min, s_max, curr in sal_jobs
        if 20000 <= ((s_min + s_max) / 2.0) <= 500000
    )

    salary_stats: Dict[str, object] = {
        "valid_count": len(valid_mids),
        "total_jobs": total_jobs,
        "coverage_pct": round((len(valid_mids) / total_jobs) * 100.0, 1)
        if total_jobs > 0
        else 0.0,
        "sufficient_data": len(valid_mids) >= 10,
        "currencies": dict(currency_counts),
    }
    if valid_mids:
        n = len(valid_mids)
        median_val = (
            valid_mids[n // 2]
            if n % 2 == 1
            else (valid_mids[n // 2 - 1] + valid_mids[n // 2]) / 2.0
        )
        salary_stats.update(
            {
                "min_salary": round(min(valid_mids), 2),
                "median_salary": round(median_val, 2),
                "mean_salary": round(sum(valid_mids) / n, 2),
                "max_salary": round(max(valid_mids), 2),
            }
        )

    return {
        "total_jobs": total_jobs,
        "remote_split": {
            "remote": remote_jobs,
            "onsite_or_hybrid": onsite_jobs,
            "remote_pct": remote_pct,
        },
        "top_skills": _top_skills_query(db, limit=15),
        "categories": _category_distribution(db),
        "locations": _location_distribution(db, limit=12),
        "top_companies": top_companies,
        "experience_levels": experience_distribution,
        "employment_types": employment_distribution,
        "salary_statistics": salary_stats,
    }


@router.get("/skill-gaps/{profile_id}", response_model=SkillGapResponse)
def get_skill_gap_analysis(
    profile_id: int,
    category: Optional[str] = Query(
        default=None,
        description="Target job category to analyze (defaults to profile target_category or All Categories)",
    ),
    db: Session = Depends(get_db),
):
    """Analyze skill gaps for a candidate profile within a selected job category."""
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

    selected_cat = (
        category
        if category is not None
        else (profile.target_category or "All Categories")
    )
    candidate_skills = {cs.skill.name for cs in profile.candidate_skills if cs.skill}

    query = db.query(Job).options(
        joinedload(Job.job_skills).joinedload(JobSkill.skill)
    )
    if selected_cat and selected_cat != "All Categories":
        query = query.filter(Job.category == selected_cat)

    jobs = query.all()
    jobs_analyzed = len(jobs)

    skill_counts: Counter = Counter()
    skill_categories: Dict[str, Optional[str]] = {}
    match_scores = []
    jobs_with_skills = 0

    for job in jobs:
        req_skills = [js.skill.name for js in job.job_skills if js.skill]
        if not req_skills:
            continue
        jobs_with_skills += 1

        for js in job.job_skills:
            if js.skill:
                skill_counts[js.skill.name] += 1
                skill_categories[js.skill.name] = js.skill.category

        match_res = compute_skill_match(candidate_skills, req_skills)
        if match_res["is_matchable"] and match_res["match_percentage"] is not None:
            match_scores.append(match_res["match_percentage"])

    denom = max(1, jobs_with_skills)
    have_list = []
    missing_list = []

    for skill_name, count in skill_counts.most_common():
        item = SkillDemandItem(
            skill_name=skill_name,
            skill_category=skill_categories.get(skill_name),
            demand_count=count,
            demand_pct=round((count / denom) * 100.0, 1),
            candidate_has=(skill_name in candidate_skills),
        )
        if item.candidate_has:
            have_list.append(item)
        else:
            missing_list.append(item)

    avg_match = (
        round(sum(match_scores) / len(match_scores), 1) if match_scores else 0.0
    )
    top_recs = [
        f"{m.skill_name} (requested in {m.demand_count} jobs — {m.demand_pct}% of listings)"
        for m in missing_list[:5]
    ]

    return SkillGapResponse(
        profile_id=profile.id,
        profile_name=profile.full_name,
        selected_category=selected_cat,
        jobs_analyzed=jobs_analyzed,
        jobs_with_skills=jobs_with_skills,
        candidate_skills_in_demand=have_list,
        missing_skills_ranked=missing_list[:20],
        average_match_pct=avg_match,
        top_recommendations=top_recs,
    )
