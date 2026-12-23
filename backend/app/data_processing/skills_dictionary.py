"""Standardized technical skills dictionary for SkillMatch.

Contains 80 standardized technical skills grouped by category, along with
common synonyms/aliases for transparent, explainable dictionary-based matching.
No LLMs, BERT, or black-box NLP models are used so every match can be
explained directly during a university viva.
"""

from typing import Dict, List

# Format: Standardized Skill Name -> {"category": str, "aliases": List[str]}
SKILLS_DICTIONARY: Dict[str, Dict[str, object]] = {
    # Programming Languages
    "Python": {"category": "Programming Languages", "aliases": ["python", "python3", "py"]},
    "Java": {"category": "Programming Languages", "aliases": ["java"]},
    "JavaScript": {"category": "Programming Languages", "aliases": ["javascript", "js", "ecmascript", "es6"]},
    "TypeScript": {"category": "Programming Languages", "aliases": ["typescript", "ts"]},
    "C++": {"category": "Programming Languages", "aliases": ["c++", "cpp"]},
    "C#": {"category": "Programming Languages", "aliases": ["c#", "csharp", "c-sharp"]},
    "Go": {"category": "Programming Languages", "aliases": ["golang", "go lang"]},
    "Rust": {"category": "Programming Languages", "aliases": ["rust", "rustlang"]},
    "PHP": {"category": "Programming Languages", "aliases": ["php"]},
    "Ruby": {"category": "Programming Languages", "aliases": ["ruby"]},
    "Scala": {"category": "Programming Languages", "aliases": ["scala"]},
    "Kotlin": {"category": "Programming Languages", "aliases": ["kotlin"]},
    "Swift": {"category": "Programming Languages", "aliases": ["swift"]},
    "R": {"category": "Programming Languages", "aliases": ["r programming", "r language", "rstudio"]},
    "Bash": {"category": "Programming Languages", "aliases": ["bash", "shell scripting", "shell script"]},

    # Databases & Data Warehousing
    "SQL": {"category": "Databases", "aliases": ["sql", "structured query language", "t-sql", "pl/sql"]},
    "MySQL": {"category": "Databases", "aliases": ["mysql"]},
    "PostgreSQL": {"category": "Databases", "aliases": ["postgresql", "postgres"]},
    "MongoDB": {"category": "Databases", "aliases": ["mongodb", "mongo"]},
    "SQLite": {"category": "Databases", "aliases": ["sqlite", "sqlite3"]},
    "Redis": {"category": "Databases", "aliases": ["redis"]},
    "Elasticsearch": {"category": "Databases", "aliases": ["elasticsearch", "elastic search"]},
    "Snowflake": {"category": "Databases", "aliases": ["snowflake"]},
    "BigQuery": {"category": "Databases", "aliases": ["bigquery", "google bigquery"]},
    "NoSQL": {"category": "Databases", "aliases": ["nosql", "no-sql"]},

    # Frontend Development
    "React": {"category": "Frontend", "aliases": ["react", "reactjs", "react.js"]},
    "Next.js": {"category": "Frontend", "aliases": ["next.js", "nextjs"]},
    "Angular": {"category": "Frontend", "aliases": ["angular", "angularjs"]},
    "Vue.js": {"category": "Frontend", "aliases": ["vue", "vue.js", "vuejs"]},
    "HTML": {"category": "Frontend", "aliases": ["html", "html5"]},
    "CSS": {"category": "Frontend", "aliases": ["css", "css3"]},
    "Tailwind CSS": {"category": "Frontend", "aliases": ["tailwind", "tailwind css", "tailwindcss"]},
    "Bootstrap": {"category": "Frontend", "aliases": ["bootstrap"]},
    "Redux": {"category": "Frontend", "aliases": ["redux", "redux toolkit"]},

    # Backend Development
    "Node.js": {"category": "Backend", "aliases": ["node.js", "nodejs", "node js"]},
    "Express.js": {"category": "Backend", "aliases": ["express.js", "expressjs", "express"]},
    "FastAPI": {"category": "Backend", "aliases": ["fastapi", "fast api"]},
    "Django": {"category": "Backend", "aliases": ["django"]},
    "Flask": {"category": "Backend", "aliases": ["flask"]},
    "Spring Boot": {"category": "Backend", "aliases": ["spring boot", "springboot", "spring framework"]},
    "ASP.NET": {"category": "Backend", "aliases": ["asp.net", ".net", "dotnet", ".net core"]},
    "Ruby on Rails": {"category": "Backend", "aliases": ["ruby on rails", "rails"]},
    "GraphQL": {"category": "Backend", "aliases": ["graphql"]},
    "REST APIs": {"category": "Backend", "aliases": ["rest api", "rest apis", "restful", "restful api", "restful apis"]},
    "Microservices": {"category": "Backend", "aliases": ["microservices", "microservice"]},

    # Data Science & Machine Learning
    "Pandas": {"category": "Data Science & ML", "aliases": ["pandas"]},
    "NumPy": {"category": "Data Science & ML", "aliases": ["numpy"]},
    "Matplotlib": {"category": "Data Science & ML", "aliases": ["matplotlib"]},
    "Seaborn": {"category": "Data Science & ML", "aliases": ["seaborn"]},
    "Scikit-learn": {"category": "Data Science & ML", "aliases": ["scikit-learn", "sklearn", "scikit learn"]},
    "TensorFlow": {"category": "Data Science & ML", "aliases": ["tensorflow", "tensor flow"]},
    "PyTorch": {"category": "Data Science & ML", "aliases": ["pytorch", "py torch"]},
    "Keras": {"category": "Data Science & ML", "aliases": ["keras"]},
    "Machine Learning": {"category": "Data Science & ML", "aliases": ["machine learning", "ml engineering", "ml models"]},
    "Deep Learning": {"category": "Data Science & ML", "aliases": ["deep learning", "neural networks"]},
    "NLP": {"category": "Data Science & ML", "aliases": ["natural language processing", "nlp"]},
    "Computer Vision": {"category": "Data Science & ML", "aliases": ["computer vision", "opencv"]},
    "Data Analysis": {"category": "Data Science & ML", "aliases": ["data analysis", "data analytics"]},
    "Data Visualization": {"category": "Data Science & ML", "aliases": ["data visualization", "data visualisation"]},
    "Statistics": {"category": "Data Science & ML", "aliases": ["statistics", "statistical analysis", "statistical modeling"]},
    "Probability": {"category": "Data Science & ML", "aliases": ["probability"]},
    "Regression": {"category": "Data Science & ML", "aliases": ["regression", "linear regression", "logistic regression"]},
    "Classification": {"category": "Data Science & ML", "aliases": ["classification"]},
    "KNN": {"category": "Data Science & ML", "aliases": ["knn", "k-nearest neighbors", "k nearest neighbors"]},
    "Apache Spark": {"category": "Data Science & ML", "aliases": ["apache spark", "pyspark", "spark"]},
    "Airflow": {"category": "Data Science & ML", "aliases": ["airflow", "apache airflow"]},
    "ETL": {"category": "Data Science & ML", "aliases": ["etl", "data pipeline", "data pipelines"]},

    # BI & Analytics Tools
    "Power BI": {"category": "Analytics & BI", "aliases": ["power bi", "powerbi"]},
    "Tableau": {"category": "Analytics & BI", "aliases": ["tableau"]},
    "Excel": {"category": "Analytics & BI", "aliases": ["microsoft excel", "ms excel", "excel"]},
    "Looker": {"category": "Analytics & BI", "aliases": ["looker"]},

    # DevOps, Cloud & Tools
    "Git": {"category": "DevOps & Cloud", "aliases": ["git"]},
    "GitHub": {"category": "DevOps & Cloud", "aliases": ["github", "github actions"]},
    "Docker": {"category": "DevOps & Cloud", "aliases": ["docker", "containers", "containerization"]},
    "Kubernetes": {"category": "DevOps & Cloud", "aliases": ["kubernetes", "k8s"]},
    "AWS": {"category": "DevOps & Cloud", "aliases": ["aws", "amazon web services"]},
    "Azure": {"category": "DevOps & Cloud", "aliases": ["azure", "microsoft azure"]},
    "GCP": {"category": "DevOps & Cloud", "aliases": ["gcp", "google cloud", "google cloud platform"]},
    "Linux": {"category": "DevOps & Cloud", "aliases": ["linux", "ubuntu", "unix"]},
    "CI/CD": {"category": "DevOps & Cloud", "aliases": ["ci/cd", "ci cd", "continuous integration", "continuous delivery"]},
    "Terraform": {"category": "DevOps & Cloud", "aliases": ["terraform"]},
    "Jenkins": {"category": "DevOps & Cloud", "aliases": ["jenkins"]},
    "Kafka": {"category": "DevOps & Cloud", "aliases": ["kafka", "apache kafka"]},
}


def get_all_skill_names() -> List[str]:
    """Return sorted list of all standardized skill names."""
    return sorted(SKILLS_DICTIONARY.keys())
