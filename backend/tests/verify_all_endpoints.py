"""End-to-end live HTTP integration test suite for SkillMatch FastAPI backend.

Tests all API routers, HTTP status codes (200, 201, 404), CORS headers,
deterministic matching accuracy, skill gap analytics, and Colab DS endpoints.
"""

import sys
import requests

BASE_URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8001"


def assert_status(resp, expected, label):
    assert resp.status_code == expected, (
        f"[FAIL] {label}: expected HTTP {expected}, got {resp.status_code} ({resp.text[:200]})"
    )
    print(f"  [PASS] {label} -> HTTP {resp.status_code}")


def main():
    print(f"Running SkillMatch End-to-End API Suite against {BASE_URL}\n")

    # 1. Root & Health + CORS check
    r = requests.get(f"{BASE_URL}/", headers={"Origin": "http://localhost:3000"})
    assert_status(r, 200, "GET /")
    assert r.headers.get("access-control-allow-origin") == "http://localhost:3000", "CORS header missing"
    print("  [PASS] CORS Allow-Origin header verified for http://localhost:3000")

    r = requests.get(f"{BASE_URL}/api/health")
    assert_status(r, 200, "GET /api/health")
    health = r.json()
    assert health["database_connected"] is True and health["table_counts"]["jobs"] > 0

    # 2. Jobs endpoints + 404 error state
    r = requests.get(f"{BASE_URL}/api/jobs", params={"page": 1, "page_size": 5, "remote": True})
    assert_status(r, 200, "GET /api/jobs (filtered remote=true)")
    jobs_page = r.json()
    assert jobs_page["total"] > 0 and len(jobs_page["items"]) > 0
    sample_job_id = jobs_page["items"][0]["id"]

    r = requests.get(f"{BASE_URL}/api/jobs/{sample_job_id}")
    assert_status(r, 200, f"GET /api/jobs/{sample_job_id}")
    assert len(r.json()["description_raw"]) > 0

    r = requests.get(f"{BASE_URL}/api/jobs/999999")
    assert_status(r, 404, "GET /api/jobs/999999 (404 error state)")

    assert_status(requests.get(f"{BASE_URL}/api/jobs/categories"), 200, "GET /api/jobs/categories")
    assert_status(requests.get(f"{BASE_URL}/api/jobs/locations"), 200, "GET /api/jobs/locations")
    assert_status(requests.get(f"{BASE_URL}/api/jobs/collection-logs"), 200, "GET /api/jobs/collection-logs")

    # 3. Skills & Profiles CRUD + 404 error state
    r = requests.get(f"{BASE_URL}/api/skills")
    assert_status(r, 200, "GET /api/skills")
    skills = r.json()
    assert len(skills) >= 50

    r = requests.post(
        f"{BASE_URL}/api/profiles",
        json={
            "full_name": "E2E Verification Student",
            "education": "BSCS 7th Semester",
            "experience_level": "Student / Fresher",
            "target_category": "Data Science",
        },
    )
    assert_status(r, 201, "POST /api/profiles")
    profile_id = r.json()["id"]

    try:
        assert_status(requests.get(f"{BASE_URL}/api/profiles/{profile_id}"), 200, "GET /api/profiles/{id}")
        assert_status(requests.get(f"{BASE_URL}/api/profiles/999999"), 404, "GET /api/profiles/999999 (404)")

        r = requests.put(
            f"{BASE_URL}/api/profiles/{profile_id}",
            json={"education": "BS Computer Science (Final Year)"},
        )
        assert_status(r, 200, "PUT /api/profiles/{id}")
        assert r.json()["education"] == "BS Computer Science (Final Year)"

        r = requests.post(
            f"{BASE_URL}/api/profiles/{profile_id}/skills",
            json={"skill_names": ["Python", "SQL", "Pandas", "Scikit-learn", "Git"]},
        )
        assert_status(r, 200, "POST /api/profiles/{id}/skills")
        added_skills = r.json()["skills"]
        assert len(added_skills) == 5

        # Remove one skill and verify
        git_id = next(s["id"] for s in added_skills if s["name"] == "Git")
        r = requests.delete(f"{BASE_URL}/api/profiles/{profile_id}/skills/{git_id}")
        assert_status(r, 200, "DELETE /api/profiles/{id}/skills/{skill_id}")
        assert len(r.json()["skills"]) == 4

        # 4. Deterministic Matching endpoints
        r = requests.get(f"{BASE_URL}/api/matching/{profile_id}", params={"limit": 10})
        assert_status(r, 200, "GET /api/matching/{profile_id}")
        match_res = r.json()
        assert match_res["total_matched_jobs"] > 0
        first_match = match_res["items"][0]
        # Verify exact formula on real returned job
        expected_pct = round((first_match["matched_count"] / first_match["total_required_skills"]) * 100.0, 1)
        assert first_match["match_percentage"] == expected_pct, (
            f"Formula mismatch: {first_match['match_percentage']} != {expected_pct}"
        )
        print(f"  [PASS] Verified exact match formula on real job #{first_match['job_id']}: {first_match['matched_count']}/{first_match['total_required_skills']} = {expected_pct}%")

        r = requests.get(f"{BASE_URL}/api/matching/{profile_id}/{first_match['job_id']}")
        assert_status(r, 200, "GET /api/matching/{profile_id}/{job_id}")

        # 5. Analytics & Skill Gap endpoints
        assert_status(requests.get(f"{BASE_URL}/api/analytics/dashboard"), 200, "GET /api/analytics/dashboard")
        assert_status(requests.get(f"{BASE_URL}/api/analytics/skills"), 200, "GET /api/analytics/skills")
        assert_status(requests.get(f"{BASE_URL}/api/analytics/categories"), 200, "GET /api/analytics/categories")
        assert_status(requests.get(f"{BASE_URL}/api/analytics/locations"), 200, "GET /api/analytics/locations")
        assert_status(requests.get(f"{BASE_URL}/api/analytics/market-insights"), 200, "GET /api/analytics/market-insights")

        r = requests.get(f"{BASE_URL}/api/analytics/skill-gaps/{profile_id}", params={"category": "Data Science"})
        assert_status(r, 200, "GET /api/analytics/skill-gaps/{profile_id}")
        assert r.json()["jobs_analyzed"] > 0

        # 6. Data Science Lab endpoints
        r = requests.get(f"{BASE_URL}/api/data-science/summary")
        assert_status(r, 200, "GET /api/data-science/summary")
        assert r.json()["dataset_summary"]["total_records"] > 0

        assert_status(requests.get(f"{BASE_URL}/api/data-science/models"), 200, "GET /api/data-science/models")
        assert_status(requests.get(f"{BASE_URL}/api/data-science/metrics"), 200, "GET /api/data-science/metrics")

    finally:
        # Clean up temporary E2E test profile directly from SQLite
        import sqlite3
        from pathlib import Path
        db_path = Path(__file__).resolve().parent.parent / "data" / "skillmatch.db"
        conn = sqlite3.connect(db_path)
        conn.execute("PRAGMA foreign_keys=ON")
        conn.execute("DELETE FROM candidate_profiles WHERE id = ?", (profile_id,))
        conn.commit()
        conn.close()

    print("\nALL 22 END-TO-END LIVE HTTP API TESTS PASSED SUCCESSFULLY!")


if __name__ == "__main__":
    main()
