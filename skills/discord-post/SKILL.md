---
name: discord-post
description: Post a message to a Discord channel. Use when the user wants to send a message to Discord.
allowed-tools: Bash, Read
---

Post a message to a Discord channel.

## Required environment variables

- `DISCORD_PROXY_URL` — the proxy base URL
- `DISCORD_PROXY_SECRET` — shared secret for proxy auth
- `DISCORD_BOT_TOKEN` — Discord bot token

## Channel resolution

If the user specifies a channel by name instead of ID, read the cached channels list at `~/.claude/discord-bridge/channels.json` and match the name to get the ID.

If the cache file doesn't exist, fetch it first:

```bash
mkdir -p ~/.claude/discord-bridge
curl -s "${DISCORD_PROXY_URL}/api/guilds" \
  -H "Authorization: Bearer ${DISCORD_PROXY_SECRET}" \
  -H "X-Discord-Bot-Token: ${DISCORD_BOT_TOKEN}" \
  > ~/.claude/discord-bridge/guilds.json
```

Then pick the first guild (or ask the user) and fetch channels:

```bash
curl -s "${DISCORD_PROXY_URL}/api/channels?guild_id=GUILD_ID" \
  -H "Authorization: Bearer ${DISCORD_PROXY_SECRET}" \
  -H "X-Discord-Bot-Token: ${DISCORD_BOT_TOKEN}" \
  > ~/.claude/discord-bridge/channels.json
```

## Posting a message

Ask the user what they want to post and which channel. Then:

```bash
curl -s -X POST "${DISCORD_PROXY_URL}/api/messages" \
  -H "Authorization: Bearer ${DISCORD_PROXY_SECRET}" \
  -H "X-Discord-Bot-Token: ${DISCORD_BOT_TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{"channel_id": "CHANNEL_ID", "content": "THE MESSAGE"}'
```

On success (HTTP 201), confirm the message was posted. On error, show the error detail.
