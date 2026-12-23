# SkillMatch — Real-World Job Matching & Skill Gap Analyzer

**SkillMatch** is a full-stack Data Science web application built for a BSCS Data Science university capstone project. It collects **real job listings** from public job APIs, extracts standardized technical skills using an explainable dictionary-based pipeline, computes **transparent job-match percentages**, analyzes **category-level skill gaps**, and presents **genuine Google Colab Machine Learning experiments** in an interactive Data Science Lab.

---

## 1. Problem Statement
University students and early-career job seekers often struggle to answer two practical questions:
1. *Which real job openings actually align with the technical skills I already know?*
2. *Which missing skills appear most frequently in my target career track so I know what to learn next?*

## 2. Project Objectives
1. Collect real, up-to-date technical job listings from documented public job APIs (no prohibited scraping, no fabricated listings).
2. Extract standardized technical skills transparently from actual job descriptions without black-box LLMs.
3. Enable students to build a skill profile and compare it against real job requirements.
4. Compute an explainable, deterministic skill-overlap percentage — **never falsely claiming it represents hiring probability**.
5. Identify prioritized missing skills by demand frequency across target job categories.
6. Demonstrate BSCS Data Science course concepts (wrangling, EDA, statistics, probability, feature engineering, KNN, Logistic Regression, Linear Regression) in 12 standalone **Google Colab** notebooks and surface the genuine exported results in the web application.

---

## 3. Core Application Features (7 Pages)
1. **Dashboard (`/`)** — Live SQLite KPIs (collected jobs, companies, extracted skills, remote jobs), top skills bar chart, category breakdown, top locations, and latest listings.
2. **Job Explorer (`/jobs`)** — Searchable, filterable real job listings (category, location, remote status, employment type, source), preserved raw descriptions, extracted skill badges, manual **Refresh Jobs** button, and direct external **Apply** links.
3. **My Profile (`/profile`)** — Create, edit, and switch candidate profiles; add/remove from 82 standardized technical skills grouped by domain.
4. **Job Matches (`/matches`)** — Ranks matchable jobs using the deterministic overlap formula with clear green (matched) vs. red (missing) skill indicators and direct Apply links.
5. **Skill Gap Analysis (`/skill-gap`)** — Category-level comparison showing skills you already have vs. most frequently demanded missing skills, with interactive Recharts visualizations and top 5 learning insights.
6. **Market Insights (`/insights`)** — Interactive charts for top 15 skills, remote vs. onsite split, categories, hiring companies, experience levels, top locations, and valid-only salary statistics.
7. **Data Science Lab (`/data-science`)** — Academic viva showcase displaying genuine exported Google Colab metrics: dataset audit, duplicates removed, missing-value analysis, descriptive statistics, empirical probabilities, KNN distance sweep, Logistic Regression confusion matrix, and Linear Regression feasibility study.

---

## 4. Technology Stack
- **Frontend**: React 18 (Create React App, JavaScript), Tailwind CSS 3, React Router v6, Recharts, Lucide React, Axios.
- **Backend**: Python 3.12, FastAPI, SQLAlchemy 2.0, SQLite, Pydantic, Pandas, NumPy, Scikit-learn, BeautifulSoup4.
- **Data Science Lab**: 12 standalone Jupyter notebooks in **Google Colab** (zero runtime dependency between the web app and Colab).

---

## 5. System Architecture & Documentation
Detailed diagrams and reference docs live in `docs/`:
- [System Architecture & Data Science Workflow Diagrams](docs/architecture.md)
- [Relational Database ER Diagram & Schema](docs/database-design.md)
- [Dataset Data Dictionary](docs/data-dictionary.md)
- [Clean Installation & Setup Guide](docs/setup-guide.md)
- [Google Colab Notebooks Guide](data-science/README.md)

---

## 6. Real-World Data Sources
All listings are collected via documented, publicly accessible JSON APIs with polite rate limiting and source attribution:
1. **Greenhouse Job Board API** (`boards-api.greenhouse.io`)
2. **Lever Postings API** (`api.lever.co`)
3. **Ashby Public Job Postings API** (`api.ashbyhq.com`)
4. **Arbeitnow API** (`arbeitnow.com/api/job-board-api`)
5. **Remotive API** (`remotive.com/api/remote-jobs`)

*Verified initial dataset snapshot:* **582 unique real technical job listings** across **149 companies**, **166 remote jobs (28.5%)**, **9 technical categories**, and **63 valid explicit salary records** (all unavailable fields preserved as `null`).

---

## 7. Database Overview
SQLite (`backend/data/skillmatch.db`) with 8 normalized relational tables and enforced foreign keys:
- `companies`, `jobs`, `skills`, `job_skills`, `candidate_profiles`, `candidate_skills`, `saved_jobs`, `collection_logs`.

---

## 8. Deterministic Job Matching Formula
SkillMatch keeps production job matching strictly separate from experimental ML models:

$$\text{Skill Match Percentage} = \left(\frac{\text{Number of Matched Required Skills}}{\text{Total Required Skills}}\right) \times 100$$

**Example:** If a job requires 5 skills (`Python, SQL, Pandas, NumPy, Machine Learning`) and a student has 3 (`Python, SQL, Pandas`), the match is `3 / 5 × 100 = 60.0%`, with `NumPy` and `Machine Learning` highlighted as missing skills.

- Jobs with `0` extracted required skills are excluded from match scoring (`is_matchable = false`) rather than showing misleading `0%` or `100%` scores.
- **Disclaimer**: Match percentage represents required skill overlap only — never the probability of receiving a job offer.

---

## 9. Data Science Methodology & Machine Learning Experiments
All 12 notebooks live in `data-science/notebooks/`:
- `01_data_collection.ipynb` → `05_skill_extraction.ipynb`: Multi-API ingestion, understanding, deduplication/wrangling, HTML/text cleaning, and 82-skill dictionary extraction.
- `06_eda.ipynb` → `08_feature_engineering.ipynb`: Visual EDA, descriptive statistics & empirical probabilities, and multi-hot binary skill feature vectors.
- `09_knn.ipynb`: K-Nearest Neighbors with Euclidean ($L_2$), Manhattan ($L_1$), and Minkowski ($p=3$) distances + a **manually solved numerical example**. Best observed on 582 real jobs: **Minkowski ($p=3$), $K=3$ — 77.66% Accuracy, 76.27% Weighted F1**.
- `10_logistic_regression.ipynb`: Multi-class job-category classification (`class_weight="balanced"`). Observed on 6 viable categories: **64.89% Accuracy, 77.39% Weighted Precision, 67.61% Weighted F1**.
- `11_linear_regression.ipynb`: Salary prediction feasibility study strictly on the **63 valid salary-labeled listings (10.8% coverage)**: **MAE \$43,110.63, RMSE \$58,848.25, $R^2$ 0.2326** — documented honestly as a small-sample limitation.
- `12_model_evaluation.ipynb`: Cross-model comparison and export of `.joblib`, `.json`, and `.csv` artifacts into `data-science/exports/` for transfer to `backend/artifacts/`.

---

## 10. Quick Start (Local)

**Terminal 1 — Backend (FastAPI):**
```powershell
cd backend
python -m venv venv
.\venv\Scripts\pip.exe install -r requirements.txt
.\venv\Scripts\python.exe -m app.database.init_db
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

**Terminal 2 — Frontend (React):**
```powershell
cd frontend
npm.cmd install
npm.cmd start
```

Open `http://localhost:3000` (Frontend) and `http://127.0.0.1:8000/docs` (FastAPI Swagger UI).

---

## 11. Backend REST API Reference

| Group | Method & Endpoint | Description |
|---|---|---|
| **System** | `GET /api/health` | API status, SQLite connectivity, and live table row counts |
| **Jobs** | `GET /api/jobs` | Paginated jobs with search, category, location, remote, employment type, and source filters |
| **Jobs** | `GET /api/jobs/{job_id}` | Full job details including preserved `description_raw` |
| **Jobs** | `POST /api/jobs/refresh` | Manually trigger collection across all 5 public job APIs |
| **Jobs** | `GET /api/jobs/categories`, `/locations`, `/collection-logs` | Filter options and collection audit history |
| **Profiles** | `GET /api/skills` | List all 82 standardized technical skills |
| **Profiles** | `GET/POST /api/profiles`, `GET/PUT /api/profiles/{id}` | Manage candidate profiles |
| **Profiles** | `POST /api/profiles/{id}/skills`, `DELETE /api/profiles/{id}/skills/{skill_id}` | Add or remove skills on a profile |
| **Matching** | `GET /api/matching/{profile_id}`, `GET /api/matching/{profile_id}/{job_id}` | Transparent deterministic skill-overlap matching |
| **Analytics** | `GET /api/analytics/dashboard`, `/skills`, `/categories`, `/locations`, `/market-insights` | Live market analytics and KPIs |
| **Analytics** | `GET /api/analytics/skill-gaps/{profile_id}` | Category-level skill gap analysis |
| **DS Lab** | `GET /api/data-science/summary`, `/models`, `/metrics` | Exported Google Colab dataset & model metrics |

---

## 12. Limitations & Future Improvements

### Honest Limitations
- **Sparse Salary Reporting**: Only ~10.8% of real public listings disclose numeric salaries, limiting Linear Regression generalization.
- **Category Imbalance**: Broad `Software Development` titles outnumber niche categories (`Frontend Development`, `Data Analytics`), affecting multi-class classification recall on minority classes.
- **Dictionary Coverage**: Dictionary-based extraction is transparent and viva-explainable, but may miss newly coined or company-specific tools outside the 82-skill dictionary.
- **Pakistan-Specific Listings**: Public international ATS APIs include remote/worldwide roles accessible from Pakistan, while local Pakistan-only postings remain limited unless a public Pakistan job API is added.

### Future Improvements
- Saved-jobs bookmarking UI (`saved_jobs` table is already modeled in SQLite).
- Expanding the standardized skill dictionary and adding curated learning resource links per missing skill.
- Integrating additional open regional job APIs as they become publicly documented.
