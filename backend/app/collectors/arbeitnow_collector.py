"""Collector for the public Arbeitnow Job Board API.

API Docs: https://www.arbeitnow.com/blog/job-board-api
Endpoint: https://www.arbeitnow.com/api/job-board-api
"""

import time
from typing import List, Tuple

from app.collectors.base import (
    REQUEST_TIMEOUT,
    NormalizedJob,
    create_http_session,
    parse_unix_timestamp,
)

ARBEITNOW_URL = "https://www.arbeitnow.com/api/job-board-api"


def collect_arbeitnow_jobs(max_pages: int = 3) -> Tuple[List[NormalizedJob], List[str]]:
    """Fetch real job listings from Arbeitnow's public API."""
    jobs: List[NormalizedJob] = []
    errors: List[str] = []
    session = create_http_session()

    for page in range(1, max_pages + 1):
        try:
            response = session.get(
                ARBEITNOW_URL,
                params={"page": page},
                timeout=REQUEST_TIMEOUT,
            )
            response.raise_for_status()
            payload = response.json()
            records = payload.get("data", [])
            if not records:
                break

            for item in records:
                title = (item.get("title") or "").strip()
                company = (item.get("company_name") or "").strip()
                description = (item.get("description") or "").strip()
                if not title or not company or not description:
                    continue

                tags = item.get("tags") or []
                job_types = item.get("job_types") or []

                jobs.append(
                    NormalizedJob(
                        external_id=str(item.get("slug") or ""),
                        source="arbeitnow",
                        source_url=item.get("url"),
                        title=title,
                        company_name=company,
                        location=(item.get("location") or "").strip() or None,
                        raw_category=", ".join(tags) if isinstance(tags, list) else None,
                        employment_type=job_types[0] if isinstance(job_types, list) and job_types else None,
                        is_remote=bool(item.get("remote")),
                        description_raw=description,
                        published_at=parse_unix_timestamp(item.get("created_at")),
                    )
                )

            if page < max_pages:
                time.sleep(0.5)
        except Exception as exc:
            errors.append(f"Arbeitnow page {page}: {exc}")
            break

    return jobs, errors
