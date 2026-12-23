"""Collector for the public Lever Postings API.

API Docs: https://github.com/lever/postings-api
Endpoint: https://api.lever.co/v0/postings/{company}?mode=json
"""

import time
from typing import Dict, List, Tuple

from app.collectors.base import (
    REQUEST_TIMEOUT,
    NormalizedJob,
    create_http_session,
    parse_unix_timestamp,
)

# Public Lever company boards with active software/data/AI roles
LEVER_BOARDS: Dict[str, str] = {
    "palantir": "Palantir",
    "spotify": "Spotify",
}


def collect_lever_jobs(max_per_board: int = 80) -> Tuple[List[NormalizedJob], List[str]]:
    """Fetch real tech job listings from public Lever postings boards."""
    jobs: List[NormalizedJob] = []
    errors: List[str] = []
    session = create_http_session()

    for idx, (board_slug, company_name) in enumerate(LEVER_BOARDS.items()):
        url = f"https://api.lever.co/v0/postings/{board_slug}"
        try:
            response = session.get(
                url,
                params={"mode": "json"},
                timeout=REQUEST_TIMEOUT,
            )
            response.raise_for_status()
            records = response.json()
            if not isinstance(records, list):
                continue

            count = 0
            for item in records:
                if count >= max_per_board:
                    break
                title = (item.get("text") or "").strip()
                desc_parts = [
                    item.get("descriptionPlain") or item.get("description") or "",
                    item.get("additionalPlain") or item.get("additional") or "",
                ]
                for lst in item.get("lists") or []:
                    if isinstance(lst, dict):
                        desc_parts.append(lst.get("text") or "")
                        desc_parts.append(lst.get("content") or "")
                description = "\n".join(part for part in desc_parts if part).strip()

                if not title or not description:
                    continue

                categories = item.get("categories") or {}
                location = (categories.get("location") or "").strip() or None
                team = categories.get("team") or categories.get("department")
                commitment = categories.get("commitment")
                workplace = (item.get("workplaceType") or "").lower()

                sal_range = item.get("salaryRange") or {}
                sal_min = sal_range.get("min")
                sal_max = sal_range.get("max")
                sal_curr = sal_range.get("currency")
                sal_raw = (
                    f"{sal_curr or ''} {sal_min}-{sal_max}".strip()
                    if sal_min or sal_max
                    else None
                )

                jobs.append(
                    NormalizedJob(
                        external_id=f"{board_slug}_{item.get('id')}",
                        source="lever",
                        source_url=item.get("hostedUrl") or item.get("applyUrl"),
                        title=title,
                        company_name=company_name,
                        location=location,
                        raw_category=team,
                        employment_type=commitment,
                        is_remote=True if workplace == "remote" else None,
                        description_raw=description,
                        salary_min=float(sal_min) if sal_min else None,
                        salary_max=float(sal_max) if sal_max else None,
                        salary_currency=sal_curr,
                        salary_raw=sal_raw,
                        published_at=parse_unix_timestamp(item.get("createdAt")),
                    )
                )
                count += 1

            if idx < len(LEVER_BOARDS) - 1:
                time.sleep(0.4)
        except Exception as exc:
            errors.append(f"Lever ({board_slug}): {exc}")

    return jobs, errors
