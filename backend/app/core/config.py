import os

# Dentro do Docker Compose o host do PostgreSQL é "db" (nome do serviço).
# O valor padrão abaixo serve para execução local fora dos containers.
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+psycopg://ritmo:ritmo_local@localhost:5433/ritmo",
)

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174",
    ).split(",")
    if origin.strip()
]
