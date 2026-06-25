#!/usr/bin/env bash
# Publish strapi-column-control@1.0.2 — run from your machine (npm login + 2FA required).
set -euo pipefail
cd "$(dirname "$0")/.."

echo "==> npm whoami"
npm whoami

echo "==> Registry latest"
npm view strapi-column-control version

echo "==> Publish (enter OTP when prompted if using 2FA)"
if [[ -n "${NPM_OTP:-}" ]]; then
  npm publish --otp="$NPM_OTP"
else
  echo "Tip: NPM_OTP=123456 $0"
  npm publish
fi

echo "==> Verify"
npm view strapi-column-control version description keywords
npm search strapi-column-control | head -5 || true

echo "Done. Update GitHub About/topics and create release v1.0.2 (see ../sources/release-notes-v1.0.2.md)."
