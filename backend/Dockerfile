FROM python:3.11-slim
WORKDIR /app
ENV PYTHONUNBUFFERED=1 POETRY_VIRTUALENVS_CREATE=false
RUN pip install --no-cache-dir poetry==2.5.2
COPY pyproject.toml poetry.lock ./
RUN poetry install --no-interaction --no-ansi --no-root
COPY . .
RUN find /app -type f -name '*.py' -exec chmod 644 {} +
EXPOSE 8000
CMD ["sh", "-c", "alembic upgrade head && exec uvicorn app.main:app --host 0.0.0.0 --port 8000"]
