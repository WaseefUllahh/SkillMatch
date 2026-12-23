"""Collector for the public Ashby Job Postings API.

API Docs: https://developers.ashbyhq.com/docs/public-job-posting-api
Endpoint: https://api.ashbyhq.com/posting-api/job-board/{job_board_name}
"""

import time
from typing import Dict, List, Tuple

from app.collectors.base import (
    REQUEST_TIMEOUT,
    NormalizedJob,
    create_http_session,
    parse_iso_datetime,
    parse_salary_string,
)

# Public Ashby company job boards
ASHBY_BOARDS: Dict[str, str] = {
    "linear": "Linear",
    "notion": "Notion",
    "supabase": "Supabase",
    "ramp": "Ramp",
    "openai": "OpenAI",
}


def collect_ashby_jobs(max_per_board: int = 65) -> Tuple[List[NormalizedJob], List[str]]:
    """Fetch real tech job listings from public Ashby job boards."""
    jobs: List[NormalizedJob] = []
    errors: List[str] = []
    session = create_http_session()

    for idx, (board_name, company_name) in enumerate(ASHBY_BOARDS.items()):
        url = f"https://api.ashbyhq.com/posting-api/job-board/{board_name}"
        try:
            response = session.get(
                url,
                params={"includeCompensation": "true"},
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
                description = (
                    item.get("descriptionPlain")
                    or item.get("descriptionHtml")
                    or ""
                ).strip()
                if not title or not description:
                    continue

                location = (item.get("location") or "").strip() or None
                department = item.get("department") or item.get("team")
                employment_type = item.get("employmentType")
                is_remote = item.get("isRemote")

                # Parse Ashby compensation summary when explicitly provided
                comp = item.get("compensation") or {}
                comp_summary = comp.get("compensationTierSummary") or ""
                sal_min, sal_max, sal_curr, sal_raw = parse_salary_string(comp_summary)

                jobs.append(
                    NormalizedJob(
                        external_id=f"{board_name}_{item.get('id')}",
                        source="ashby",
                        source_url=item.get("jobUrl") or item.get("applyUrl"),
                        title=title,
                        company_name=company_name,
                        location=location,
                        raw_category=department,
                        employment_type=employment_type,
                        is_remote=bool(is_remote) if is_remote is not None else None,
                        description_raw=description,
                        salary_min=sal_min,
                        salary_max=sal_max,
                        salary_currency=sal_curr,
                        salary_raw=sal_raw,
                        published_at=parse_iso_datetime(item.get("publishedAt")),
                    )
                )
                count += 1

            if idx < len(ASHBY_BOARDS) - 1:
                time.sleep(0.4)
        except Exception as exc:
            errors.append(f"Ashby ({board_name}): {exc}")

    return jobs, errors
