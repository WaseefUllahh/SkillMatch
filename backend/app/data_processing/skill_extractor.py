"""Dictionary-based technical skill extractor and job metadata normalizers.

Uses compiled boundary-aware regex patterns over the standardized skill
dictionary so that:
- Multi-word phrases ("Machine Learning", "Power BI", "Tailwind CSS") match accurately.
- Special-character skills ("C++", "C#", ".NET", "CI/CD", "Node.js") match accurately.
- Substring false positives (e.g., matching "Java" inside "JavaScript" or "R" inside words)
  are avoided.
"""

import re
from typing import Dict, List, Optional, Tuple

from app.data_processing.skills_dictionary import SKILLS_DICTIONARY
from app.data_processing.text_cleaner import clean_text_for_extraction


def _build_alias_pattern(alias: str) -> re.Pattern:
    """Compile a boundary-aware regex for a skill alias."""
    escaped = re.escape(alias.lower())
    # Use non-alphanumeric boundaries so C++, C#, .NET, CI/CD match reliably
    pattern = rf"(?<![a-z0-9]){escaped}(?![a-z0-9])"
    return re.compile(pattern, flags=re.IGNORECASE)


# Pre-compile patterns once at module import for fast extraction
_COMPILED_SKILL_PATTERNS: List[Tuple[str, List[re.Pattern]]] = [
    (skill_name, [_build_alias_pattern(alias) for alias in meta["aliases"]])
    for skill_name, meta in SKILLS_DICTIONARY.items()
]


def extract_skills(title: Optional[str], description: Optional[str]) -> Tuple[str, List[str]]:
    """Clean job text and extract unique standardized technical skills.

    Returns:
        Tuple of (cleaned_description, sorted_unique_skill_names)
    """
    cleaned_desc = clean_text_for_extraction(description)
    cleaned_title = clean_text_for_extraction(title)
    combined_text = f"{cleaned_title} {cleaned_desc}".strip()

    if not combined_text:
        return "", []

    matched_skills: List[str] = []
    for skill_name, patterns in _COMPILED_SKILL_PATTERNS:
        if any(p.search(combined_text) for p in patterns):
            matched_skills.append(skill_name)

    # Deduplicate and sort for deterministic output
    unique_skills = sorted(set(matched_skills))
    return cleaned_desc, unique_skills


# Ordered category keyword rules matching the 9 project target categories
CATEGORY_RULES: List[Tuple[str, List[str]]] = [
    ("Machine Learning", ["machine learning", "ml engineer", "mlops", "applied scientist"]),
    ("Artificial Intelligence", ["artificial intelligence", "ai engineer", "ai researcher", "computer vision", "nlp engineer", "llm"]),
    ("Data Science", ["data scientist", "data science", "research scientist", "quantitative analyst"]),
    ("Data Analytics", ["data analyst", "data analytics", "business intelligence", "bi analyst", "analytics engineer", "bi developer"]),
    ("DevOps and Cloud", ["devops", "cloud engineer", "site reliability", "sre", "platform engineer", "infrastructure engineer", "kubernetes"]),
    ("Frontend Development", ["frontend", "front-end", "front end", "react developer", "ui engineer", "angular developer", "vue developer"]),
    ("Backend Development", ["backend", "back-end", "back end", "api engineer", "python developer", "java developer", "node.js developer", "golang"]),
    ("Full Stack Development", ["full stack", "full-stack", "fullstack"]),
    ("Software Development", ["software engineer", "software developer", "swe", "application developer", "systems engineer", "mobile engineer", "ios engineer", "android engineer", "data engineer", "qa engineer", "security engineer"]),
]

# Non-tech department/title keywords to exclude when filtering public company boards
NON_TECH_EXCLUSIONS = [
    "account executive", "sales ", "recruiter", "recruiting", "talent acquisition",
    "human resources", "people partner", "marketing", "copywriter", "customer support",
    "customer success", "legal counsel", "attorney", "accountant", "accounting",
    "finance manager", "payroll", "office manager", "receptionist", "facilities",
    "executive assistant", "brand designer", "social media", "public relations",
]


def classify_job_category(title: Optional[str], raw_category: Optional[str] = None) -> Optional[str]:
    """Map a job title and source category into one of the 9 target tech categories.

    Returns None if the listing appears to be a non-technical role (e.g., Sales, HR, Legal).
    """
    title_lower = (title or "").lower()
    raw_cat_lower = (raw_category or "").lower()
    combined = f"{title_lower} {raw_cat_lower}".strip()

    if not combined:
        return None

    # Exclude clearly non-technical roles based on job title
    if any(excl in title_lower for excl in NON_TECH_EXCLUSIONS):
        return None

    # Check title first for highest precision
    for category, keywords in CATEGORY_RULES:
        if any(kw in title_lower for kw in keywords):
            return category

    # Fall back to combined title + source department/category
    for category, keywords in CATEGORY_RULES:
        if any(kw in combined for kw in keywords):
            return category

    # Catch generic engineering/developer titles
    if any(k in title_lower for k in ["engineer", "developer", "programmer", "architect", "data "]):
        return "Software Development"

    return None


def extract_experience_level(title: Optional[str], description: Optional[str]) -> Optional[str]:
    """Extract experience level ONLY when explicitly indicated in title or text.

    Returns None when no clear experience requirement is stated.
    """
    title_l = (title or "").lower()
    if any(k in title_l for k in ["intern", "internship", "co-op", "graduate", "entry level", "entry-level", "trainee"]):
        return "Entry / Intern"
    if any(k in title_l for k in ["junior", "jr.", "jr ", "associate"]):
        return "Junior"
    if any(k in title_l for k in ["principal", "staff", "lead", "head of", "director", "vp ", "architect"]):
        return "Lead / Principal"
    if any(k in title_l for k in ["senior", "sr.", "sr "]):
        return "Senior"
    if any(k in title_l for k in ["mid-level", "mid level", "intermediate"]):
        return "Mid-Level"

    # Check explicit year ranges in description (e.g., "3+ years", "5-7 years")
    desc_l = (description or "").lower()
    match = re.search(r"(\d+)\s*(?:\+|-\s*\d+)?\s+years?\s+of\s+(?:relevant\s+|professional\s+|industry\s+)?experience", desc_l)
    if match:
        years = int(match.group(1))
        if years <= 1:
            return "Entry / Intern"
        if years <= 2:
            return "Junior"
        if years <= 4:
            return "Mid-Level"
        if years <= 7:
            return "Senior"
        return "Lead / Principal"

    return None


def detect_remote_status(title: Optional[str], location: Optional[str], explicit_remote: Optional[bool] = None) -> bool:
    """Determine if a job is explicitly marked as remote."""
    if explicit_remote is True:
        return True
    combined = f"{title or ''} {location or ''}".lower()
    return any(k in combined for k in ["remote", "work from home", "wfh", "anywhere", "distributed"])


def normalize_employment_type(raw_type: Optional[str]) -> Optional[str]:
    """Normalize employment type strings while returning None if unavailable."""
    if not raw_type:
        return None
    val = raw_type.strip().lower().replace("_", " ").replace("-", " ")
    if not val:
        return None
    if "full" in val:
        return "Full-time"
    if "part" in val:
        return "Part-time"
    if "intern" in val:
        return "Internship"
    if "contract" in val or "freelance" in val:
        return "Contract"
    return raw_type.strip().title()
