#!/usr/bin/env bash

set -o errexit
set -o nounset

# Build frontend
cd frontend-react
pnpm install --frozen-lockfile
pnpm build

# Install backend dependencies and collect static files
cd ../backend
uv sync --locked
uv run --locked python manage.py collectstatic --noinput --clear

# Build Python package
cd ..
uv build backend --out-dir dist
