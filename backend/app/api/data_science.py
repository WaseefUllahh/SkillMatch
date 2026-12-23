"""Data Science Lab endpoints serving genuine exported Google Colab artifacts."""

import json
from typing import Any, Dict

from fastapi import APIRouter, HTTPException

from app.config import ARTIFACTS_DIR

router = APIRouter(prefix="/api/data-science", tags=["Data Science Lab"])


def _load_metrics_artifact() -> Dict[str, Any]:
    metrics_path = ARTIFACTS_DIR / "experiment_metrics.json"
    if not metrics_path.exists():
        raise HTTPException(
            status_code=404,
            detail=(
                "Exported Colab experiment_metrics.json not found in backend/artifacts/. "
                "Run Notebook 12 in Google Colab and copy exports/ to backend/artifacts/."
            ),
        )
    with open(metrics_path, "r", encoding="utf-8") as f:
        return json.load(f)


@router.get("/summary")
def get_data_science_summary():
    """Return dataset, preprocessing, missing-value, and feature engineering summary."""
    data = _load_metrics_artifact()
    available_files = sorted([p.name for p in ARTIFACTS_DIR.iterdir() if p.is_file()])
    return {
        "exported_at": data.get("exported_at"),
        "dataset_summary": data.get("dataset_summary", {}),
        "missing_values": data.get("missing_values", {}),
        "feature_engineering": data.get("feature_engineering", {}),
        "statistics": data.get("statistics", {}),
        "matching_vs_ml_distinction": data.get("matching_vs_ml_distinction", {}),
        "artifact_files": available_files,
    }


@router.get("/models")
def get_data_science_models():
    """Return structured overview of experimental ML models and their validity status."""
    data = _load_metrics_artifact()
    models = data.get("models", {})
    return {
        "exported_at": data.get("exported_at"),
        "matching_vs_ml_distinction": data.get("matching_vs_ml_distinction", {}),
        "models": [
            {
                "id": "knn",
                "name": "K-Nearest Neighbors (KNN)",
                "status": models.get("knn", {}).get("status", "unknown"),
                "task": models.get("knn", {}).get("task"),
                "plain_explanation": (
                    "Compares binary skill vectors using Euclidean (L2), Manhattan (L1), "
                    "and Minkowski (p=3) distances to find similar jobs and classify categories."
                ),
                "summary": models.get("knn", {}).get("best_config"),
                "notes": models.get("knn", {}).get("notes"),
            },
            {
                "id": "logistic_regression",
                "name": "Logistic Regression",
                "status": models.get("logistic_regression", {}).get("status", "unknown"),
                "task": models.get("logistic_regression", {}).get("task"),
                "plain_explanation": (
                    "Linear multi-class classifier predicting a job's technical category "
                    "from its required skill vector and remote status, using balanced class weights."
                ),
                "summary": {
                    "accuracy": models.get("logistic_regression", {}).get("accuracy"),
                    "f1_weighted": models.get("logistic_regression", {}).get("f1_weighted"),
                },
                "notes": models.get("logistic_regression", {}).get("notes"),
            },
            {
                "id": "linear_regression",
                "name": "Linear Regression (Salary Feasibility)",
                "status": models.get("linear_regression", {}).get("status", "unknown"),
                "task": models.get("linear_regression", {}).get("task"),
                "plain_explanation": (
                    "Tests whether explicit annual midpoint salary can be predicted from skill count, "
                    "remote status, and top skills. Evaluated strictly on real salary-labeled jobs."
                ),
                "summary": {
                    "valid_salary_records": models.get("linear_regression", {}).get("valid_salary_records"),
                    "r2": models.get("linear_regression", {}).get("r2"),
                    "rmse": models.get("linear_regression", {}).get("rmse"),
                },
                "notes": models.get("linear_regression", {}).get("limitation_note")
                or models.get("linear_regression", {}).get("notes"),
            },
        ],
    }


@router.get("/metrics")
def get_data_science_metrics():
    """Return full exported experimental evaluation metrics for all models."""
    data = _load_metrics_artifact()
    return {
        "exported_at": data.get("exported_at"),
        "models": data.get("models", {}),
    }
