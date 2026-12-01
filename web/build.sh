#!/bin/sh
# Vercel build step (vercel.json "buildCommand"): copy the site into dist/ and write the site's
# own address into the share-card tags, which must be absolute URLs (X, iMessage, Slack, LinkedIn).
# The address comes from, in order: SITE_URL (set it in Vercel for a custom domain if you like),
# Vercel's production domain, or this deployment's own address. Without any of them the tags stay
# relative, which is fine locally.
#   sh build.sh                                   # local check: writes dist/
#   SITE_URL=https://example.org sh build.sh
set -eu
cd "$(dirname "$0")"

SITE="${SITE_URL:-}"
if [ -z "$SITE" ] && [ -n "${VERCEL_PROJECT_PRODUCTION_URL:-}" ]; then SITE="https://$VERCEL_PROJECT_PRODUCTION_URL"; fi
if [ -z "$SITE" ] && [ -n "${VERCEL_URL:-}" ]; then SITE="https://$VERCEL_URL"; fi
SITE="${SITE%/}"

rm -rf dist
mkdir dist
for f in *; do
  case "$f" in
    dist|build.sh|vercel.json|selftest.html|selftest.js) ;;
    *) cp -R "$f" dist/ ;;
  esac
done
for f in dist/*.html; do
  sed "s#%SITE%#$SITE#g" "$f" > "$f.tmp" && mv "$f.tmp" "$f"
done
if grep -l "%SITE%" dist/*.html >/dev/null 2>&1; then echo "build: placeholder left in a page" >&2; exit 1; fi
echo "build: dist/ ready, share cards point at ${SITE:-relative paths}"
