#!/usr/bin/env bash

set -o errexit
set -o nounset

mkdir -p backend/client

# Build frontend
cd frontend
export PUBLIC_PATH="/static/_nuxt/"
yarn install
yarn build
cp -r dist ../backend/client/

# Install backend dependencies and collect static files
cd ../backend
uv sync --locked
uv run --locked task collectstatic

# Build Python package
cd ..
uv build backend --out-dir dist
