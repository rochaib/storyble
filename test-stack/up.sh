#!/usr/bin/env bash
# Starts the local test stack and applies the migrations to a fresh database.
# Usage: test-stack/up.sh        then: . test-stack/env.sh
set -euo pipefail
cd "$(dirname "$0")"

[ -d neon-proxy/node_modules ] || npm ci --prefix neon-proxy --no-audit --no-fund --silent

docker compose up -d --wait --quiet-pull

for f in ../migrations/*.sql; do
  docker compose exec -T postgres psql -q -v ON_ERROR_STOP=1 -U postgres -d storyble < "$f" > /dev/null
done

echo "Test stack is up: Postgres (via the Neon proxy on :4444) and Redis (Upstash API on :8079)."
echo "Next: . test-stack/env.sh"
