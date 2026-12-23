# SkillMatch Backend (FastAPI + SQLite)

## Setup

```powershell
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
```

## Initialize Database

```powershell
python -m app.database.init_db
```

## Run Development Server

```powershell
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Interactive API documentation is available at `http://127.0.0.1:8000/docs`.
