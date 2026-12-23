# SkillMatch — Clean Installation & Setup Guide

## Prerequisites
- **Python 3.10+** (tested on Python 3.12)
- **Node.js 18+** & **npm** (tested on Node 24 / npm 11)
- Internet connection (for initial package installation and manual public job API collection)

---

## 1. Backend Setup (FastAPI + SQLite)

### Windows PowerShell
```powershell
cd "C:\Users\wajer danger\Desktop\Semester 7\Data Sciences\final project\backend"
python -m venv venv
.\venv\Scripts\pip.exe install -r requirements.txt
.\venv\Scripts\python.exe -m app.database.init_db
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### macOS / Linux
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python -m app.database.init_db
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Verify the backend at:
- Health Check: `http://127.0.0.1:8000/api/health`
- Interactive Swagger API Docs: `http://127.0.0.1:8000/docs`

---

## 2. Frontend Setup (Create React App + Tailwind CSS)

### Windows PowerShell
> **Note:** On Windows systems where PowerShell blocks `npm.ps1`, use `npm.cmd`.

```powershell
cd "C:\Users\wajer danger\Desktop\Semester 7\Data Sciences\final project\frontend"
npm.cmd install
npm.cmd start
```

### macOS / Linux
```bash
cd frontend
npm install
npm start
```

Open `http://localhost:3000` in your browser.

---

## 3. Collecting Real Job Listings
- Click the **Refresh Jobs** button in the top navigation bar (or call `POST http://127.0.0.1:8000/api/jobs/refresh`).
- Real job listings are fetched from Greenhouse, Lever, Ashby, Arbeitnow, and Remotive, deduplicated, skill-extracted, and stored in `backend/data/skillmatch.db`.
- A fresh CSV snapshot is automatically exported to `backend/data/collected_jobs_snapshot.csv`.

---

## 4. Running Google Colab Notebooks & Importing Artifacts
1. Upload `data-science/notebooks/` and `data-science/raw_jobs_snapshot.csv` to Google Drive or directly into Google Colab.
2. Execute Notebooks `01_data_collection.ipynb` through `12_model_evaluation.ipynb` in order.
3. Download the generated files from `exports/`:
   - `experiment_metrics.json`
   - `skill_dictionary.json`
   - `feature_definitions.json`
   - `cleaned_jobs.csv`
   - `knn_model.joblib`, `logistic_regression_model.joblib`, `linear_regression_model.joblib`
4. Copy them into `backend/artifacts/` and refresh the **Data Science Lab** page (`/data-science`).
