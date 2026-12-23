"""FastAPI entry point for the SkillMatch backend."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import analytics, data_science, health, jobs, matching, profiles
from app.config import API_DESCRIPTION, API_TITLE, API_VERSION, CORS_ORIGINS
from app.database.init_db import init_database


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize SQLite tables on application startup."""
    init_database()
    yield


app = FastAPI(
    title=API_TITLE,
    version=API_VERSION,
    description=API_DESCRIPTION,
    lifespan=lifespan,
)

# Allow React dev server to call the FastAPI backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(health.router)
app.include_router(jobs.router)
app.include_router(profiles.router)
app.include_router(matching.router)
app.include_router(analytics.router)
app.include_router(data_science.router)


@app.get("/", tags=["Root"])
def root():
    """Root welcome endpoint."""
    return {
        "name": API_TITLE,
        "version": API_VERSION,
        "docs_url": "/docs",
        "health_url": "/api/health",
    }
