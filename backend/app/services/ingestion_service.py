"""Job ingestion, validation, deduplication, and skill extraction service."""

from datetime import datetime, timezone
import hashlib
from typing import Callable, Dict, List, Optional, Tuple

import pandas as pd
from sqlalchemy.orm import Session

from app.collectors.arbeitnow_collector import collect_arbeitnow_jobs
from app.collectors.ashby_collector import collect_ashby_jobs
from app.collectors.base import NormalizedJob
from app.collectors.greenhouse_collector import collect_greenhouse_jobs
from app.collectors.lever_collector import collect_lever_jobs
from app.collectors.remotive_collector import collect_remotive_jobs
from app.config import DATA_DIR
from app.data_processing.skill_extractor import (
    classify_job_category,
    detect_remote_status,
    extract_experience_level,
    extract_skills,
    normalize_employment_type,
)
from app.data_processing.skills_dictionary import SKILLS_DICTIONARY
from app.models.db_models import CollectionLog, Company, Job, JobSkill, Skill


def _utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def compute_dedup_hash(company_name: str, title: str, location: Optional[str]) -> str:
    """Compute a deterministic SHA-256 hash for duplicate detection."""
    key = "|".join(
        [
            company_name.strip().lower(),
            title.strip().lower(),
            (location or "unknown").strip().lower(),
        ]
    )
    return hashlib.sha256(key.encode("utf-8")).hexdigest()


def ensure_skills_seeded(db: Session) -> Dict[str, Skill]:
    """Ensure all standardized dictionary skills exist in the skills table."""
    existing = {s.name: s for s in db.query(Skill).all()}
    added = False
    for skill_name, meta in SKILLS_DICTIONARY.items():
        if skill_name not in existing:
            skill = Skill(name=skill_name, category=str(meta["category"]))
            db.add(skill)
            existing[skill_name] = skill
            added = True
    if added:
        db.commit()
        existing = {s.name: s for s in db.query(Skill).all()}
    return existing


def _get_or_create_company(
    db: Session, company_cache: Dict[str, Company], name: str
) -> Company:
    clean_name = name.strip()
    cache_key = clean_name.lower()
    if cache_key in company_cache:
        return company_cache[cache_key]

    existing = db.query(Company).filter(Company.name == clean_name).first()
    if existing:
        company_cache[cache_key] = existing
        return existing

    company = Company(name=clean_name)
    db.add(company)
    db.flush()
    company_cache[cache_key] = company
    return company


COLLECTOR_REGISTRY: Dict[str, Callable[[], Tuple[List[NormalizedJob], List[str]]]] = {
    "greenhouse": collect_greenhouse_jobs,
    "lever": collect_lever_jobs,
    "ashby": collect_ashby_jobs,
    "arbeitnow": collect_arbeitnow_jobs,
    "remotive": collect_remotive_jobs,
}


def run_job_collection(
    db: Session, sources: Optional[List[str]] = None
) -> Dict[str, object]:
    """Collect real jobs from public APIs, deduplicate, extract skills, and store in SQLite."""
    selected_sources = (
        [s for s in sources if s in COLLECTOR_REGISTRY]
        if sources
        else list(COLLECTOR_REGISTRY.keys())
    )

    skill_map = ensure_skills_seeded(db)
    existing_hashes = {row[0] for row in db.query(Job.dedup_hash).all()}
    company_cache: Dict[str, Company] = {
        c.name.lower(): c for c in db.query(Company).all()
    }

    total_fetched = 0
    total_inserted = 0
    total_duplicates = 0
    source_summaries = []

    for source_name in selected_sources:
        collector_fn = COLLECTOR_REGISTRY[source_name]
        started_at = _utcnow()
        fetched = 0
        inserted = 0
        duplicates = 0
        errors: List[str] = []

        try:
            normalized_jobs, collector_errors = collector_fn()
            errors.extend(collector_errors)
            fetched = len(normalized_jobs)

            for item in normalized_jobs:
                # Filter to relevant technical job categories
                category = classify_job_category(item.title, item.raw_category)
                if not category:
                    continue

                dedup_hash = compute_dedup_hash(
                    item.company_name, item.title, item.location
                )
                if dedup_hash in existing_hashes:
                    duplicates += 1
                    continue

                cleaned_desc, extracted_skill_names = extract_skills(
                    item.title, item.description_raw
                )
                is_remote = detect_remote_status(
                    item.title, item.location, item.is_remote
                )
                experience_level = extract_experience_level(
                    item.title, cleaned_desc
                )
                employment_type = normalize_employment_type(item.employment_type)

                company = _get_or_create_company(db, company_cache, item.company_name)

                job = Job(
                    external_id=item.external_id or None,
                    source=item.source,
                    source_url=item.source_url,
                    title=item.title,
                    company_id=company.id,
                    location=item.location,
                    category=category,
                    employment_type=employment_type,
                    is_remote=is_remote,
                    description_raw=item.description_raw,
                    description_clean=cleaned_desc,
                    experience_level=experience_level,
                    salary_min=item.salary_min,
                    salary_max=item.salary_max,
                    salary_currency=item.salary_currency,
                    salary_raw=item.salary_raw,
                    published_at=item.published_at,
                    collected_at=_utcnow(),
                    dedup_hash=dedup_hash,
                )
                db.add(job)
                db.flush()

                for skill_name in extracted_skill_names:
                    skill_obj = skill_map.get(skill_name)
                    if skill_obj:
                        db.add(JobSkill(job_id=job.id, skill_id=skill_obj.id))

                existing_hashes.add(dedup_hash)
                inserted += 1

            db.commit()

            if errors and inserted == 0 and fetched == 0:
                status = "failed"
            elif errors:
                status = "partial"
            else:
                status = "success"

        except Exception as exc:
            db.rollback()
            status = "failed"
            errors.append(str(exc))

        completed_at = _utcnow()
        log_entry = CollectionLog(
            source=source_name,
            status=status,
            jobs_fetched=fetched,
            jobs_inserted=inserted,
            duplicates_skipped=duplicates,
            error_message="; ".join(errors)[:1000] if errors else None,
            started_at=started_at,
            completed_at=completed_at,
        )
        db.add(log_entry)
        db.commit()

        total_fetched += fetched
        total_inserted += inserted
        total_duplicates += duplicates

        source_summaries.append(
            {
                "source": source_name,
                "status": status,
                "jobs_fetched": fetched,
                "jobs_inserted": inserted,
                "duplicates_skipped": duplicates,
                "error_message": log_entry.error_message,
            }
        )

    export_jobs_snapshot_csv(db)

    return {
        "total_fetched": total_fetched,
        "total_inserted": total_inserted,
        "total_duplicates_skipped": total_duplicates,
        "total_jobs_in_db": db.query(Job).count(),
        "sources": source_summaries,
    }


def export_jobs_snapshot_csv(db: Session) -> Optional[str]:
    """Export collected real jobs from SQLite to a CSV snapshot for Google Colab."""
    jobs = db.query(Job).all()
    if not jobs:
        return None

    rows = []
    for j in jobs:
        skills_list = sorted([js.skill.name for js in j.job_skills if js.skill])
        rows.append(
            {
                "job_id": j.id,
                "external_id": j.external_id,
                "source": j.source,
                "title": j.title,
                "company_name": j.company.name if j.company else None,
                "location": j.location,
                "category": j.category,
                "employment_type": j.employment_type,
                "is_remote": j.is_remote,
                "experience_level": j.experience_level,
                "salary_min": j.salary_min,
                "salary_max": j.salary_max,
                "salary_currency": j.salary_currency,
                "salary_raw": j.salary_raw,
                "published_at": j.published_at.isoformat() if j.published_at else None,
                "collected_at": j.collected_at.isoformat() if j.collected_at else None,
                "source_url": j.source_url,
                "description_raw": j.description_raw,
                "extracted_skills": ", ".join(skills_list),
                "skill_count": len(skills_list),
            }
        )

    snapshot_path = DATA_DIR / "collected_jobs_snapshot.csv"
    pd.DataFrame(rows).to_csv(snapshot_path, index=False, encoding="utf-8")
    return str(snapshot_path)
