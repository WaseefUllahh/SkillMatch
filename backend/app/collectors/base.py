"""Base collector utilities, shared HTTP client, and normalized job schema."""

from dataclasses import dataclass
from datetime import datetime, timezone
import re
from typing import Optional, Tuple

import requests

DEFAULT_HEADERS = {
    "User-Agent": "SkillMatch-BSCS-DataScience-Project/1.0 (Academic Job Analysis)",
    "Accept": "application/json",
}

REQUEST_TIMEOUT = 20


@dataclass
class NormalizedJob:
    """Standardized representation of a real job listing from any public API."""

    external_id: Optional[str]
    source: str
    source_url: Optional[str]
    title: str
    company_name: str
    location: Optional[str]
    raw_category: Optional[str]
    employment_type: Optional[str]
    is_remote: Optional[bool]
    description_raw: str
    salary_min: Optional[float] = None
    salary_max: Optional[float] = None
    salary_currency: Optional[str] = None
    salary_raw: Optional[str] = None
    published_at: Optional[datetime] = None


def create_http_session() -> requests.Session:
    """Create a configured requests Session with polite headers."""
    session = requests.Session()
    session.headers.update(DEFAULT_HEADERS)
    return session


def parse_iso_datetime(value: Optional[str]) -> Optional[datetime]:
    """Parse an ISO-8601 datetime string into naive UTC datetime, or None."""
    if not value or not isinstance(value, str):
        return None
    try:
        cleaned = value.strip().replace("Z", "+00:00")
        dt = datetime.fromisoformat(cleaned)
        if dt.tzinfo is not None:
            dt = dt.astimezone(timezone.utc).replace(tzinfo=None)
        return dt
    except (ValueError, TypeError):
        return None


def parse_unix_timestamp(value) -> Optional[datetime]:
    """Parse a Unix timestamp (seconds or milliseconds) into naive UTC datetime."""
    if value is None:
        return None
    try:
        ts = float(value)
        # Convert milliseconds to seconds if needed
        if ts > 1e12:
            ts = ts / 1000.0
        if ts <= 0:
            return None
        return datetime.fromtimestamp(ts, tz=timezone.utc).replace(tzinfo=None)
    except (ValueError, TypeError, OSError):
        return None


def parse_salary_string(
    raw_salary: Optional[str],
) -> Tuple[Optional[float], Optional[float], Optional[str], Optional[str]]:
    """Parse explicit annual salary text if provided by the API.

    Never invents salaries. Only parses clear numeric ranges with recognizable
    currency symbols/codes (e.g., '$120,000 - $150,000', 'EUR 70k - 90k').
    Returns (salary_min, salary_max, currency, salary_raw).
    """
    if not raw_salary or not isinstance(raw_salary, str):
        return None, None, None, None

    cleaned = raw_salary.strip()
    if not cleaned:
        return None, None, None, None

    # Detect currency
    currency = None
    upper = cleaned.upper()
    if "$" in cleaned or "USD" in upper:
        currency = "USD"
    elif "€" in cleaned or "EUR" in upper:
        currency = "EUR"
    elif "£" in cleaned or "GBP" in upper:
        currency = "GBP"
    elif "PKR" in upper or "RS" in upper:
        currency = "PKR"
    elif "CAD" in upper:
        currency = "CAD"

    # Extract numbers like 120,000 or 120k
    matches = re.findall(r"(\d[\d,\.]*)\s*(k)?", cleaned, flags=re.IGNORECASE)
    values = []
    for num_str, k_suffix in matches:
        try:
            num = float(num_str.replace(",", ""))
            if k_suffix:
                num *= 1000.0
            # Keep plausible annual salary figures (ignore hourly rates < 1000 or junk years)
            if 10000 <= num <= 1000000:
                values.append(num)
        except ValueError:
            continue

    if not values:
        return None, None, currency, cleaned
    if len(values) == 1:
        return values[0], values[0], currency, cleaned
    return min(values[0], values[1]), max(values[0], values[1]), currency, cleaned
