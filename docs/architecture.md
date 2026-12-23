# SkillMatch — System Architecture & Data Science Workflow

## 1. System Architecture Diagram

SkillMatch follows a clean, monolithic full-stack architecture designed for transparency, local reproducibility, and easy defense in a university viva. Google Colab is strictly an **offline academic experimentation environment** — the running web application never depends on a live Colab session.

```mermaid
flowchart TD
    User["Student / Job Seeker (Browser)"] --> ReactUI["React Frontend (CRA + Tailwind + Recharts)"]

    subgraph PublicAPIs["Public Job Board APIs (No Scraping)"]
        GH["Greenhouse API"]
        LV["Lever API"]
        AS["Ashby API"]
        AN["Arbeitnow API"]
        RM["Remotive API"]
    end

    subgraph Backend["FastAPI Backend (Python + SQLAlchemy)"]
        RouterJobs["Jobs Router (/api/jobs)"]
        RouterProfiles["Profiles & Skills Router (/api/profiles, /api/skills)"]
        RouterMatch["Deterministic Matching Engine (/api/matching)"]
        RouterAnalytics["Analytics & Skill Gap Router (/api/analytics)"]
        RouterDS["Data Science Lab Router (/api/data-science)"]
        Ingestion["Ingestion & Dictionary Skill Extractor"]
    end

    subgraph Storage["Local Persistence"]
        SQLite[("SQLite Database (skillmatch.db)")]
        Artifacts["Exported Colab Artifacts (backend/artifacts/)"]
    end

    subgraph Colab["Google Colab (Offline Academic Lab)"]
        NB["12 Jupyter Notebooks (01 to 12)"]
        Exports["Exported Metrics, Models & CSV"]
        NB --> Exports
    end

    ReactUI <-->|"Axios REST JSON"| RouterJobs
    ReactUI <-->|"Axios REST JSON"| RouterProfiles
    ReactUI <-->|"Axios REST JSON"| RouterMatch
    ReactUI <-->|"Axios REST JSON"| RouterAnalytics
    ReactUI <-->|"Axios REST JSON"| RouterDS

    PublicAPIs -->|"Manual Refresh Trigger"| Ingestion
    RouterJobs --> Ingestion
    Ingestion --> SQLite
    RouterJobs --> SQLite
    RouterProfiles --> SQLite
    RouterMatch --> SQLite
    RouterAnalytics --> SQLite

    Exports -.->|"Manual Copy into backend/artifacts/"| Artifacts
    RouterDS --> Artifacts
```

---

## 2. Data Science Workflow Diagram

```mermaid
flowchart LR
    S1["01 Data Collection (5 Public APIs)"] --> S2["02 Data Understanding"]
    S2 --> S3["03 Data Wrangling & Deduplication"]
    S3 --> S4["04 Text Preprocessing"]
    S4 --> S5["05 Dictionary Skill Extraction (82 Skills)"]
    S5 --> S6["06 Exploratory Data Analysis"]
    S6 --> S7["07 Statistics & Probability"]
    S7 --> S8["08 Feature Engineering (Binary Vectors)"]
    S8 --> S9["09 KNN & Distance Measures"]
    S8 --> S10["10 Logistic Regression (Category)"]
    S8 --> S11["11 Linear Regression (Salary Feasibility)"]
    S9 --> S12["12 Evaluation & Artifact Export"]
    S10 --> S12
    S11 --> S12
    S12 --> BackendArt["FastAPI Data Science Lab"]
```

---

## 3. Key Architectural Decisions (Viva Defense)

1. **Deterministic Matching vs. Experimental ML**:
   - Candidate job matching uses a 100% explainable mathematical formula: `(Matched Required Skills / Total Required Skills) × 100`.
   - Machine learning models (KNN, Logistic Regression, Linear Regression) are evaluated academically in Google Colab and displayed transparently in the **Data Science Lab** without conflating them with hiring probability.
2. **Dictionary-Based Skill Extraction**:
   - Uses an 82-skill standardized dictionary with aliases and boundary-aware regex instead of black-box LLMs or BERT, ensuring every extracted skill can be traced and explained during a viva.
3. **Zero Fabricated Data**:
   - Missing salaries, experience levels, locations, and publication dates remain `null` in SQLite and are audited honestly in EDA and Linear Regression.
4. **No Microservices / No Docker / No Colab Runtime Dependency**:
   - Runs locally with just Python (FastAPI + SQLite) and Node.js (Create React App).
