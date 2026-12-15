#!/usr/bin/env bash
# Run the same build + smoke test as "Phase 2 - CI", on your own machine.
set -euo pipefail
cd "$(dirname "$0")/.."
docker build -t game2048:local .
docker rm -f web2048 >/dev/null 2>&1 || true
docker run -d --name web2048 -p 8080:80 game2048:local
sleep 3
if curl -sf http://localhost:8080 | grep -q "2048"; then
  echo "Smoke test passed - open http://localhost:8080"
else
  echo "Smoke test FAILED"; docker logs web2048; exit 1
fi
