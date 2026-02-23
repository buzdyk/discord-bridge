---
name: discord-activity
description: Fetch recent messages from a Discord channel. Use when the user wants to see what's happening in Discord.
allowed-tools: Bash, Read
---

Fetch and display recent messages from a Discord channel.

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

## Fetching activity

```bash
curl -s "${DISCORD_PROXY_URL}/api/activity?channel_id=CHANNEL_ID&limit=50" \
  -H "Authorization: Bearer ${DISCORD_PROXY_SECRET}" \
  -H "X-Discord-Bot-Token: ${DISCORD_BOT_TOKEN}"
```

If the user specifies a different limit, adjust accordingly.

## Formatting the response

Display the messages as a readable digest:

```
**#channel** — last N messages

**username** (2 hours ago): message content
**username** (yesterday): message content
...
```

Use relative timestamps. Do not dump raw JSON to the user.
