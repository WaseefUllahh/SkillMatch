# SkillMatch — Relational Database Design

SkillMatch uses **SQLite** with **SQLAlchemy ORM** and enforces foreign key constraints (`PRAGMA foreign_keys=ON`) on every connection.

## Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    companies ||--o{ jobs : publishes
    jobs ||--o{ job_skills : requires
    skills ||--o{ job_skills : extracted_in
    candidate_profiles ||--o{ candidate_skills : possesses
    skills ||--o{ candidate_skills : listed_in
    candidate_profiles ||--o{ saved_jobs : bookmarks
    jobs ||--o{ saved_jobs : saved_by

    companies {
        int id PK
        string name UK
        string website
        datetime created_at
    }

    jobs {
        int id PK
        string external_id
        string source
        string source_url
        string title
        int company_id FK
        string location
        string category
        string employment_type
        bool is_remote
        text description_raw
        text description_clean
        string experience_level
        float salary_min
        float salary_max
        string salary_currency
        string salary_raw
        datetime published_at
        datetime collected_at
        string dedup_hash UK
    }

    skills {
        int id PK
        string name UK
        string category
    }

    job_skills {
        int id PK
        int job_id FK
        int skill_id FK
    }

    candidate_profiles {
        int id PK
        string full_name
        string education
        string experience_level
        string target_category
        datetime created_at
        datetime updated_at
    }

    candidate_skills {
        int id PK
        int profile_id FK
        int skill_id FK
    }

    saved_jobs {
        int id PK
        int profile_id FK
        int job_id FK
        datetime saved_at
    }

    collection_logs {
        int id PK
        string source
        string status
        int jobs_fetched
        int jobs_inserted
        int duplicates_skipped
        text error_message
        datetime started_at
        datetime completed_at
    }
```

## Design Highlights

- **Traceability**: `jobs.description_raw` preserves the original unmodified job description from the source API alongside `jobs.source` and `jobs.source_url`.
- **Duplicate Prevention**: `jobs.dedup_hash` stores a unique SHA-256 hash of `(company_name, title, location)` so repeated refreshes never duplicate listings.
- **Many-to-Many Normalization**: `job_skills` and `candidate_skills` use composite unique constraints (`uq_job_skill`, `uq_candidate_skill`) and `ON DELETE CASCADE`.
- **Auditability**: Every manual `POST /api/jobs/refresh` records a per-source audit entry in `collection_logs`.
