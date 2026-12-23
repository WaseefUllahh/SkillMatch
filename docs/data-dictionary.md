# SkillMatch — Dataset Data Dictionary

This data dictionary describes every field stored in SQLite (`jobs` table) and exported in `collected_jobs_snapshot.csv` / `cleaned_jobs.csv` for Google Colab analysis.

| Column | Type | Nullable | Description | Example |
|---|---|---|---|---|
| `job_id` | Integer | No | Internal primary key in SQLite | `42` |
| `external_id` | String | Yes | Original job identifier from the source API | `gitlab_7481920` |
| `source` | String | No | Public API source name | `greenhouse`, `lever`, `ashby`, `arbeitnow`, `remotive` |
| `title` | String | No | Job title as published by the employer | `Senior Data Scientist` |
| `company_name` | String | No | Standardized hiring company name | `Databricks` |
| `location` | String | Yes | Geographic location or remote region (`null` if absent) | `Remote - Worldwide`, `Berlin, Germany` |
| `category` | String | Yes | Normalized technical role category (9 target categories) | `Data Science`, `Software Development` |
| `employment_type` | String | Yes | Normalized contract type (`null` if absent) | `Full-time`, `Contract`, `Internship` |
| `is_remote` | Boolean | No | Whether the job is explicitly marked as remote | `true` / `false` |
| `experience_level` | String | Yes | Seniority level derived only when explicitly stated | `Entry / Intern`, `Junior`, `Mid-Level`, `Senior`, `Lead / Principal` |
| `salary_min` | Float | Yes | Explicit annual lower salary bound (`null` if absent) | `120000.0` |
| `salary_max` | Float | Yes | Explicit annual upper salary bound (`null` if absent) | `160000.0` |
| `salary_currency` | String | Yes | Reported currency code when salary is present | `USD`, `EUR`, `GBP` |
| `salary_raw` | String | Yes | Original unparsed salary text from API | `$120,000 - $160,000` |
| `published_at` | DateTime | Yes | ISO-8601 UTC publication timestamp (`null` if absent) | `2026-12-10T14:22:00` |
| `collected_at` | DateTime | No | UTC timestamp when SkillMatch ingested the record | `2026-12-18T19:01:20` |
| `source_url` | String | Yes | Direct external application / job posting URL | `https://boards.greenhouse.io/...` |
| `description_raw` | Text | No | Original unmodified job description (preserved for traceability) | `"We are looking for..."` |
| `description_clean` | Text | Yes | HTML-stripped, lowercased, whitespace-normalized text | `"we are looking for python sql..."` |
| `extracted_skills` | String | Yes | Comma-separated standardized technical skills extracted | `AWS, Docker, Python, SQL` |
| `skill_count` | Integer | No | Number of unique standardized skills extracted from the job | `4` |
| `dedup_hash` | String | No | Unique SHA-256 hash of `(company, title, location)` for deduplication | `a3f9c2...` |
