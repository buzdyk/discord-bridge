---
name: discord-discover
description: List Discord guilds and channels the bot has access to. Use when the user wants to see available servers or channels, or wants to refresh the cached list.
allowed-tools: Bash, Read
---

List guilds and channels the bot can access. Results are cached locally for use by other discord-bridge skills.

## Required environment variables

- `DISCORD_PROXY_URL` — the proxy base URL
- `DISCORD_PROXY_SECRET` — shared secret for proxy auth
- `DISCORD_BOT_TOKEN` — Discord bot token

## Fetching guilds

```bash
mkdir -p ~/.claude/discord-bridge
curl -s "${DISCORD_PROXY_URL}/api/guilds" \
  -H "Authorization: Bearer ${DISCORD_PROXY_SECRET}" \
  -H "X-Discord-Bot-Token: ${DISCORD_BOT_TOKEN}" \
  > ~/.claude/discord-bridge/guilds.json
```

## Fetching channels

After fetching guilds, ask the user which guild (or use the only one if there's just one), then:

```bash
curl -s "${DISCORD_PROXY_URL}/api/channels?guild_id=GUILD_ID" \
  -H "Authorization: Bearer ${DISCORD_PROXY_SECRET}" \
  -H "X-Discord-Bot-Token: ${DISCORD_BOT_TOKEN}" \
  > ~/.claude/discord-bridge/channels.json
```

## Display format

```
Guilds:
- Guild Name (id: 123456789)

Channels in Guild Name:
- #general (id: 123456789, text)
- #announcements (id: 987654321, announcement)
```

## Refresh

If the user says "refresh" or the cache already exists, re-fetch and overwrite. Always show the updated list after fetching.
