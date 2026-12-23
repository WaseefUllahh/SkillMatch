"""Simple, explainable text preprocessing utilities for job descriptions.

Preserves original job descriptions separately while producing a clean,
normalized text string suitable for dictionary-based skill extraction.
"""

import html
import re
from typing import Optional

from bs4 import BeautifulSoup


def strip_html(raw_text: Optional[str]) -> str:
    """Convert HTML job descriptions to plain readable text."""
    if not raw_text:
        return ""
    unescaped = html.unescape(raw_text)
    if "<" in unescaped and ">" in unescaped:
        soup = BeautifulSoup(unescaped, "html.parser")
        text = soup.get_text(separator=" ")
    else:
        text = unescaped
    return re.sub(r"\s+", " ", text).strip()


def clean_text_for_extraction(raw_text: Optional[str]) -> str:
    """Preprocess raw description text for skill extraction.

    Steps:
    1. Strip HTML tags and decode HTML entities.
    2. Convert to lowercase.
    3. Remove unnecessary punctuation while keeping technical symbols
       needed for skills like C++, C#, .NET, Node.js, CI/CD, and Scikit-learn.
    4. Normalize whitespace.
    """
    if not raw_text:
        return ""
    plain = strip_html(raw_text).lower()
    # Keep alphanumeric, spaces, and technical symbols: + # . / -
    cleaned = re.sub(r"[^a-z0-9\+\#\./\-\s]", " ", plain)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned
