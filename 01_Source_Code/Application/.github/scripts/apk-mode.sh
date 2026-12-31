#!/usr/bin/env bash
# Decides which APK to build from the server address. Reads SERVER_URL and HAS_KEYSTORE, writes to $GITHUB_ENV/$GITHUB_OUTPUT.
set -euo pipefail

fail() {
  echo "::error::$1"
  exit 1
}

url="${SERVER_URL%/}"
[ -n "$url" ] || fail "No server address. Set the repository variable APK_SERVER_URL, or type one when starting the workflow."

if [[ "$url" =~ ^https://[A-Za-z0-9.-]+(:[0-9]+)?$ ]]; then
  [ "$HAS_KEYSTORE" = "true" ] || fail "An HTTPS release must be signed. Add the AXIOM_RELEASE_* secrets first (see README)."
  mode=release
  echo "VITE_ALLOWED_ORIGINS=$url" >> "$GITHUB_ENV"
elif [[ "$url" =~ ^http://((10|192\.168|172\.(1[6-9]|2[0-9]|3[01]))(\.[0-9]{1,3})+)(:[0-9]+)?$ ]]; then
  mode=demo
  echo "VITE_DEV_HTTP_HOST=${BASH_REMATCH[1]}" >> "$GITHUB_ENV"
else
  fail "The server address must be https://…, or http:// with a private network address for a demo build."
fi

echo "VITE_API_BASE_URL=$url" >> "$GITHUB_ENV"
echo "mode=$mode" >> "$GITHUB_OUTPUT"
echo "Building a $mode APK."
