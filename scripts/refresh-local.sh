#!/usr/bin/env bash
# Read silently from the terminal. Do not store a key in a file or command history.
set -eu
cd "$(dirname "$0")/.."
if [ -z "${GENRANK_API_KEY:-}" ]; then
  read -r -s -p "GenRank API 키 > " GENRANK_API_KEY
  printf '\n'
fi
GENRANK_API_KEY="$GENRANK_API_KEY" node scripts/refresh-genrank.mjs
unset GENRANK_API_KEY
SKIP_GENRANK_CHECK=1 npm run build
npm test
