# Discord Bridge — Specification

## Overview

A local MCP server (stdio transport) that enables Claude Code to interact with Discord:

1. **Post messages** to channels and threads.
2. **Retrieve activity** — fetch recent messages from channels.
3. **Discover channels** — list available text channels in a guild.

The server runs locally, calls Discord API directly, and communicates with Claude Code via the Model Context Protocol over stdio. No proxy or deployment needed.

---

## Architecture

```
┌──────────────┐      stdio       ┌─────────────────┐      HTTPS       ┌─────────────┐
│  Claude Code  │ ◄─────────────► │  MCP Server      │ ───────────────► │ Discord API  │
│              │                  │  (local process)  │                  │              │
└──────────────┘                  └─────────────────┘                   └─────────────┘
                                        │
                                        ▼
                                  DISCORD_BOT_TOKEN
                                  DISCORD_GUILD_ID
```

---

## MCP Tools

### `discord_post`

Post a message to a Discord channel.

**Input:**
| Param | Type | Required | Description |
|---|---|---|---|
| `channel_id` | string | yes | The channel to post to |
| `content` | string | yes | Message content |
| `thread_id` | string | no | Post within a thread |

**Returns:** Confirmation with message ID, or error detail.

### `discord_activity`

Fetch recent messages from a channel.

**Input:**
| Param | Type | Required | Description |
|---|---|---|---|
| `channel_id` | string | yes | The channel to read from |
| `limit` | number | no | Messages to fetch (1-100, default 50) |
| `before` | string | no | Fetch messages before this message ID |

**Returns:** JSON array of `{ id, author, content, timestamp }`.

### `discord_discover`

List text channels in the configured guild.

**Input:** None (uses `DISCORD_GUILD_ID` from environment).

**Returns:** JSON array of `{ id, name, type }` for text and announcement channels.

---

## Configuration

Two environment variables:

| Variable | Description |
|---|---|
| `DISCORD_BOT_TOKEN` | Discord bot token |
| `DISCORD_GUILD_ID` | Discord server (guild) ID |

Set via `~/.claude/settings.json` or `.env` file. The `.mcp.json` in the project root registers the server with Claude Code and references these variables.

---

## Discord Bot Setup (prerequisites)

1. Create a bot application at https://discord.com/developers/applications.
2. Generate a bot token under Bot settings.
3. Enable **Message Content Intent** under Bot settings.
4. Invite the bot to the target guild with permissions:
   - View Channels, Send Messages, Read Message History, Embed Links, Attach Files, Add Reactions, Create Public Threads, Send Messages in Threads
   - Permissions integer: `309237763136`

---

## Security Considerations

- **Tokens stay local.** The bot token never leaves the user's machine except in direct HTTPS calls to Discord's API.
- **No deployment surface.** No proxy or server to secure — the MCP server runs as a local subprocess.
- **HTTPS only** — all Discord API calls use TLS.

---

## Project Structure

```
discord-bridge/
├── src/index.ts          # MCP server entry point
├── test/smoke.ts         # MCP client-based smoke test
├── .mcp.json             # MCP server registration
├── package.json
├── tsconfig.json
├── .env.example
├── settings.json.example
├── Makefile
├── docs/
│   └── spec.md           # this file
└── dist/                 # build output (gitignored)
```
