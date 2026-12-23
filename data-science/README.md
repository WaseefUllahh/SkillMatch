# SkillMatch — Google Colab Data Science Workflow

This folder contains the complete academic Data Science component of **SkillMatch**, organized into **12 sequential Jupyter notebooks** designed to run independently in **Google Colab**.

> **Important Architectural Principle:**  
> The SkillMatch web application (React + FastAPI) does **not** depend on a live Google Colab session. Instead, you run these notebooks in Google Colab to perform EDA, statistics, feature engineering, and ML experiments, then copy the exported artifacts from `exports/` into `backend/artifacts/`.

---

## Notebook Sequence

| # | Notebook | BSCS Data Science Topics Covered |
|---|---|---|
| 01 | `01_data_collection.ipynb` | Public Job APIs (Greenhouse, Lever, Ashby, Arbeitnow, Remotive), JSON parsing, CSV export |
| 02 | `02_data_understanding.ipynb` | Pandas inspection, dimensions, dtypes, descriptive stats, unique counts, missing values |
| 03 | `03_data_wrangling.ipynb` | Duplicate removal, missing-value strategy, column standardization, category & date cleaning |
| 04 | `04_text_preprocessing.ipynb` | HTML stripping, lowercasing, symbol handling (`C++`, `C#`, `CI/CD`), whitespace normalization |
| 05 | `05_skill_extraction.ipynb` | Dictionary-based skill extraction (82 skills), phrase matching, synonyms, viva walkthrough |
| 06 | `06_eda.ipynb` | Top demanded skills, categories, locations, remote vs onsite, companies, valid salary analysis |
| 07 | `07_statistics_probability.ipynb` | Mean, median, mode, variance, std dev, range, percentiles, correlation, empirical probabilities |
| 08 | `08_feature_engineering.ipynb` | Binary skill vectors, category/remote encoding, skill counts, description length, candidate vectors |
| 09 | `09_knn.ipynb` | K-Nearest Neighbors, choosing K, Euclidean / Manhattan / Minkowski distances + manual worked example |
| 10 | `10_logistic_regression.ipynb` | Multi-class job category classification, accuracy, precision, recall, F1, confusion matrix |
| 11 | `11_linear_regression.ipynb` | Salary prediction on valid salary records only, MAE, MSE, RMSE, R², honest limitation analysis |
| 12 | `12_model_evaluation.ipynb` | Cross-model comparison, deterministic matching vs ML distinction, exporting artifacts for FastAPI |

---

## How to Run in Google Colab

### Option A — Using Google Drive (Recommended)
1. Upload the `data-science/` folder (including `raw_jobs_snapshot.csv` and `notebooks/`) to your Google Drive at `MyDrive/SkillMatch/data-science/`.
2. Open Google Colab (`https://colab.research.google.com/`), click **File → Open notebook → Google Drive**, and open `01_data_collection.ipynb`.
3. Mount Google Drive in Colab when prompted, or set `DATA_DIR = "/content/drive/MyDrive/SkillMatch/data-science"`.
4. Run notebooks **01 through 12** in order. (You may skip live API calls in Notebook 01 and start from `raw_jobs_snapshot.csv` if you want reproducible results matching the local database.)

### Option B — Direct Upload in Colab
1. Open any notebook in Google Colab via **File → Upload notebook**.
2. Upload `raw_jobs_snapshot.csv` (or the output CSV from the previous notebook) to the Colab `/content/` working directory.
3. Run all cells (`Runtime → Run all`).

---

## Transferring Exported Artifacts to the FastAPI Backend

Notebook 12 (`12_model_evaluation.ipynb`) saves finalized artifacts into `data-science/exports/`:
- `experiment_metrics.json` — Real preprocessing stats, dataset summary, KNN, Logistic Regression, and Linear Regression evaluation metrics
- `skill_dictionary.json` — Standardized 82-skill dictionary and categories
- `feature_definitions.json` — Ordered binary skill feature vector schema
- `cleaned_jobs.csv` — Cleaned and skill-extracted dataset
- `knn_model.joblib` — Trained NearestNeighbors model for similar-job lookup
- `logistic_regression_model.joblib` — Trained category classifier (when valid)
- `linear_regression_model.joblib` — Trained salary regressor (when valid)

To load your newly exported Colab artifacts into the local FastAPI backend:
1. Download the `exports/` files from Google Colab.
2. Copy them into `backend/artifacts/`.
3. Restart (or refresh) the FastAPI backend — the **Data Science Lab** page automatically reads from `backend/artifacts/experiment_metrics.json`.
