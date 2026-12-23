"""Transparent, deterministic Job Matching Engine for SkillMatch.

Formula:
    Skill Match Percentage = (Number of Matched Required Skills / Total Required Skills) * 100

Important Academic & Product Rules:
- Completely separate from experimental ML models (KNN, Logistic Regression, Linear Regression).
- Never claims that a match percentage predicts hiring probability.
- Handles jobs with 0 extracted required skills gracefully (returns match_percentage=None,
  is_matchable=False) instead of producing a misleading 0% or 100% score.
"""

from typing import Dict, Iterable, List, Optional


def compute_skill_match(
    candidate_skills: Iterable[str],
    job_required_skills: Iterable[str],
) -> Dict[str, object]:
    """Compare candidate skills against a job's extracted required skills.

    Returns a transparent dictionary containing matched skills, missing skills,
    counts, and exact skill-overlap percentage (or None if job has no skills).
    """
    cand_set = {s.strip() for s in candidate_skills if s and s.strip()}
    req_set = {s.strip() for s in job_required_skills if s and s.strip()}

    total_required = len(req_set)
    if total_required == 0:
        return {
            "is_matchable": False,
            "match_percentage": None,
            "matched_skills": [],
            "missing_skills": [],
            "matched_count": 0,
            "missing_count": 0,
            "total_required_skills": 0,
        }

    matched = sorted(req_set.intersection(cand_set))
    missing = sorted(req_set.difference(cand_set))
    match_pct = round((len(matched) / total_required) * 100.0, 1)

    return {
        "is_matchable": True,
        "match_percentage": match_pct,
        "matched_skills": matched,
        "missing_skills": missing,
        "matched_count": len(matched),
        "missing_count": len(missing),
        "total_required_skills": total_required,
    }
