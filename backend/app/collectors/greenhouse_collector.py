"""Collector for the public Greenhouse Job Board API.

API Docs: https://developers.greenhouse.io/job-board.html
Endpoint: https://boards-api.greenhouse.io/v1/boards/{board_token}/jobs?content=true
"""

import time
from typing import Dict, List, Tuple

from app.collectors.base import (
    REQUEST_TIMEOUT,
    NormalizedJob,
    create_http_session,
    parse_iso_datetime,
)

# Public Greenhouse company boards with active software/data engineering roles
GREENHOUSE_BOARDS: Dict[str, str] = {
    "gitlab": "GitLab",
    "cloudflare": "Cloudflare",
    "stripe": "Stripe",
    "databricks": "Databricks",
    "mongodb": "MongoDB",
    "datadog": "Datadog",
    "figma": "Figma",
}


def collect_greenhouse_jobs(max_per_board: int = 75) -> Tuple[List[NormalizedJob], List[str]]:
    """Fetch real tech job listings from public Greenhouse boards."""
    jobs: List[NormalizedJob] = []
    errors: List[str] = []
    session = create_http_session()

    for idx, (board_token, company_name) in enumerate(GREENHOUSE_BOARDS.items()):
        url = f"https://boards-api.greenhouse.io/v1/boards/{board_token}/jobs"
        try:
            response = session.get(
                url,
                params={"content": "true"},
                timeout=REQUEST_TIMEOUT,
            )
            response.raise_for_status()
            payload = response.json()
            records = payload.get("jobs", [])

            count = 0
            for item in records:
                if count >= max_per_board:
                    break
                title = (item.get("title") or "").strip()
                description = (item.get("content") or "").strip()
                if not title or not description:
                    continue

                loc_obj = item.get("location") or {}
                location = (loc_obj.get("name") or "").strip() or None
                departments = item.get("departments") or []
                dept_names = [d.get("name", "") for d in departments if isinstance(d, dict)]

                jobs.append(
                    NormalizedJob(
                        external_id=f"{board_token}_{item.get('id')}",
                        source="greenhouse",
                        source_url=item.get("absolute_url"),
                        title=title,
                        company_name=company_name,
                        location=location,
                        raw_category=", ".join(d for d in dept_names if d) or None,
                        employment_type=None,
                        is_remote=None,
                        description_raw=description,
                        published_at=parse_iso_datetime(item.get("updated_at") or item.get("first_published")),
                    )
                )
                count += 1

            if idx < len(GREENHOUSE_BOARDS) - 1:
                time.sleep(0.4)
        except Exception as exc:
            errors.append(f"Greenhouse ({board_token}): {exc}")

    return jobs, errors
