#!/usr/bin/env bash
# Stops the local test stack. The database lives in memory, so it's gone too.
set -euo pipefail
cd "$(dirname "$0")"
docker compose down --volumes --remove-orphans
