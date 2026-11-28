#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "Usage: ./scripts/security-checks.sh https://your-app.onrender.com"
  exit 1
fi

BASE_URL="${1%/}"

echo "1) Public health check"
curl -i "$BASE_URL/api/health"

echo
echo "2) Request without a token (expected 401)"
curl -i "$BASE_URL/api/capsules"

echo
echo "3) Request with an invalid token (expected 401)"
curl -i -H "Cookie: token=fake-token-123" "$BASE_URL/api/capsules"
