.PHONY: up down logs migrate test test-backend test-frontend lint format build e2e check
POETRY ?= poetry
NPM ?= npm

up:
	docker compose up -d --build --wait

down:
	docker compose down

logs:
	docker compose logs --tail=100

migrate:
	docker compose exec -T backend alembic upgrade head

test-backend:
	cd backend && $(POETRY) run pytest

test-frontend:
	cd frontend && $(NPM) test

test: test-backend test-frontend

lint:
	cd backend && $(POETRY) run ruff check .
	cd backend && $(POETRY) run ruff format --check .
	cd frontend && $(NPM) run check

format:
	cd backend && $(POETRY) run ruff check --fix .
	cd backend && $(POETRY) run ruff format .
	cd frontend && $(NPM) exec biome check -- --write .

build:
	cd frontend && $(NPM) run build

e2e: up
	cd frontend && $(NPM) run test:e2e

check: lint test build