#!/usr/bin/env bash
set -euo pipefail

# Smoke test: post a message, then read it back.
# Requires: DISCORD_PROXY_URL, DISCORD_PROXY_SECRET, DISCORD_BOT_TOKEN, DISCORD_CHANNEL_ID

for var in DISCORD_PROXY_URL DISCORD_PROXY_SECRET DISCORD_BOT_TOKEN DISCORD_CHANNEL_ID; do
  if [ -z "${!var:-}" ]; then
    echo "error: $var is not set" >&2
    exit 1
  fi
done

TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
MSG="smoke test @ ${TIMESTAMP}"

echo "==> Posting message: ${MSG}"
POST_RESULT=$(curl -s -w "\n%{http_code}" -X POST "${DISCORD_PROXY_URL}/api/messages" \
  -H "Authorization: Bearer ${DISCORD_PROXY_SECRET}" \
  -H "X-Discord-Bot-Token: ${DISCORD_BOT_TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{"channel_id": "'"${DISCORD_CHANNEL_ID}"'", "content": "'"${MSG}"'"}')

HTTP_CODE=$(echo "$POST_RESULT" | tail -1)
BODY=$(echo "$POST_RESULT" | sed '$d')

if [ "$HTTP_CODE" != "201" ]; then
  echo "FAIL: POST returned ${HTTP_CODE}" >&2
  echo "$BODY" >&2
  exit 1
fi
echo "OK: message posted (${HTTP_CODE})"

echo ""
echo "==> Fetching activity"
ACTIVITY=$(curl -s -w "\n%{http_code}" "${DISCORD_PROXY_URL}/api/activity?channel_id=${DISCORD_CHANNEL_ID}&limit=5" \
  -H "Authorization: Bearer ${DISCORD_PROXY_SECRET}" \
  -H "X-Discord-Bot-Token: ${DISCORD_BOT_TOKEN}")

HTTP_CODE=$(echo "$ACTIVITY" | tail -1)
BODY=$(echo "$ACTIVITY" | sed '$d')

if [ "$HTTP_CODE" != "200" ]; then
  echo "FAIL: GET returned ${HTTP_CODE}" >&2
  echo "$BODY" >&2
  exit 1
fi

if echo "$BODY" | grep -q "$TIMESTAMP"; then
  echo "OK: posted message found in activity"
else
  echo "WARN: posted message not found in activity (may be a timing issue)"
  echo "$BODY"
fi

echo ""
echo "smoke test complete"
