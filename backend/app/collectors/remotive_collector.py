"""Collector for the public Remotive Remote Jobs API.

API Docs: https://github.com/remotive-com/remote-jobs-api
Endpoint: https://remotive.com/api/remote-jobs
Attribution: Job listings powered by Remotive (https://remotive.com).
"""

import time
from typing import List, Tuple

from app.collectors.base import (
    REQUEST_TIMEOUT,
    NormalizedJob,
    create_http_session,
    parse_iso_datetime,
    parse_salary_string,
)

REMOTIVE_URL = "https://remotive.com/api/remote-jobs"
REMOTIVE_CATEGORIES = ["software-dev", "data", "devops-sysadmin"]


def collect_remotive_jobs(limit_per_category: int = 80) -> Tuple[List[NormalizedJob], List[str]]:
    """Fetch remote tech job listings from Remotive's public API."""
    jobs: List[NormalizedJob] = []
    errors: List[str] = []
    session = create_http_session()

    for idx, cat in enumerate(REMOTIVE_CATEGORIES):
        try:
            response = session.get(
                REMOTIVE_URL,
                params={"category": cat, "limit": limit_per_category},
                timeout=REQUEST_TIMEOUT,
            )
            response.raise_for_status()
            payload = response.json()
            records = payload.get("jobs", [])

            for item in records:
                title = (item.get("title") or "").strip()
                company = (item.get("company_name") or "").strip()
                description = (item.get("description") or "").strip()
                if not title or not company or not description:
                    continue

                sal_min, sal_max, sal_curr, sal_raw = parse_salary_string(item.get("salary"))

                jobs.append(
                    NormalizedJob(
                        external_id=str(item.get("id") or ""),
                        source="remotive",
                        source_url=item.get("url"),
                        title=title,
                        company_name=company,
                        location=(item.get("candidate_required_location") or "").strip() or "Remote",
                        raw_category=item.get("category"),
                        employment_type=item.get("job_type"),
                        is_remote=True,
                        description_raw=description,
                        salary_min=sal_min,
                        salary_max=sal_max,
                        salary_currency=sal_curr,
                        salary_raw=sal_raw,
                        published_at=parse_iso_datetime(item.get("publication_date")),
                    )
                )

            if idx < len(REMOTIVE_CATEGORIES) - 1:
                time.sleep(0.5)
        except Exception as exc:
            errors.append(f"Remotive ({cat}): {exc}")

    return jobs, errors
