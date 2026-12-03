#!/usr/bin/env bash
set -euo pipefail

# One-command deploy script for Linux / Ubuntu VPS (Docker or Nginx)
APP_DIR="${APP_DIR:-/opt/trade-screener}"
PORT="${PORT:-8080}"

echo "Building Trade Screener..."
npm ci
npm run build

if command -v docker >/dev/null 2>&1; then
  echo "Deploying via Docker on port ${PORT}..."
  docker build -t trade-screener:latest .
  docker rm -f trade-screener 2>/dev/null || true
  docker run -d --name trade-screener --restart unless-stopped -p "${PORT}:80" trade-screener:latest
  echo "Trade Screener is live on http://$(hostname -I | awk '{print $1}'):${PORT}"
else
  echo "Docker not found; static bundle is ready in ./dist (serve with nginx or 'npx vite preview --port ${PORT} --host')."
fi
