# Discord Bridge — Specification

## Overview

A Claude Code skill backed by a stateless Cloudflare Worker proxy that enables two core capabilities:

1. **Post messages** to a Discord community (channels/threads).
2. **Retrieve activity** — fetch recent message content from channels to provide an overview.

The Worker acts as a thin, stateless intermediary between the local Claude skill and the Discord API. All secrets and configuration live locally on the user's machine.

---

## Architecture

```
┌──────────────┐       HTTPS        ┌─────────────────────┐       HTTPS       ┌─────────────┐
│  Claude Skill │  ───────────────►  │  Cloudflare Worker  │  ──────────────►  │  Discord API │
│  (local MCP)  │  ◄───────────────  │  (stateless proxy)  │  ◄──────────────  │             │
└──────────────┘                     └─────────────────────┘                   └─────────────┘
       │
       ▼
  Local config
  (ENV / YAML)
```

### Why Cloudflare Workers?

- Stateless by design — no database or persistent state needed.
- Sub-millisecond cold starts; always-on.
- Free tier covers ~100k requests/day — more than enough.
- Native `fetch` API aligns well with proxying to Discord's REST API.
- Simple deployment (`wrangler deploy`).

---

## Components

### 1. Claude Skill (local)

A Claude Code skill definition that exposes two commands to the user:

| Command | Description |
|---|---|
| `/discord-post` | Post a message to a specified Discord channel or thread. |
| `/discord-activity` | Retrieve recent messages from one or more channels. |

The skill runs locally and is responsible for:

- Loading configuration and secrets from the local store.
- Constructing requests to the Cloudflare Worker.
- Formatting Discord responses for display in the Claude conversation.

### 2. Cloudflare Worker (stateless proxy)

The Worker exposes a small REST API. It receives requests from the skill, forwards them to Discord's API, and returns the response. It does **not** store any state or secrets — the caller provides the Discord bot token per-request via an auth header.

#### Endpoints

##### `POST /api/messages`

Send a message to a Discord channel.

**Request:**
```json
{
  "channel_id": "123456789",
  "content": "Hello from Claude!",
  "thread_id": "987654321"  // optional — post to a thread
}
```

**Response:** Discord's [message object](https://discord.com/developers/docs/resources/message#message-object).

##### `GET /api/activity`

Fetch recent messages from a channel.

**Query params:**
| Param | Required | Description |
|---|---|---|
| `channel_id` | yes | The channel to read from. |
| `limit` | no | Number of messages to fetch (default: 50, max: 100). |
| `before` | no | Snowflake ID — fetch messages before this message. |

**Response:**
```json
{
  "channel_id": "123456789",
  "channel_name": "general",
  "messages": [
    {
      "id": "111",
      "author": "username",
      "content": "message text",
      "timestamp": "2026-02-23T10:00:00Z",
      "attachments": [],
      "thread_id": null
    }
  ]
}
```

##### `GET /api/channels`

List available channels in a guild (for discovery / autocomplete).

**Query params:**
| Param | Required | Description |
|---|---|---|
| `guild_id` | yes | The Discord server (guild) ID. |

**Response:** Array of `{ id, name, type }`.

#### Authentication

Every request to the Worker must include:

```
Authorization: Bearer <shared_secret>
X-Discord-Bot-Token: <discord_bot_token>
```

- `Authorization` — a shared secret between the skill and the Worker, preventing unauthorized use of the deployed Worker endpoint.
- `X-Discord-Bot-Token` — the Discord bot token, forwarded to Discord's API as `Authorization: Bot <token>`.

The Worker validates the shared secret, then uses the bot token for the Discord API call. Neither value is stored.

### 3. Local Configuration

Secrets and settings are stored locally. The user chooses one of two formats:

#### Option A: Environment variables

```bash
# .env (gitignored)
DISCORD_BOT_TOKEN=your-bot-token
DISCORD_GUILD_ID=123456789
WORKER_URL=https://discord-bridge.<your-subdomain>.workers.dev
WORKER_SHARED_SECRET=a-random-secret
```

#### Option B: YAML config file

```yaml
# config.yaml (gitignored)
discord:
  bot_token: "your-bot-token"
  guild_id: "123456789"

worker:
  url: "https://discord-bridge.<your-subdomain>.workers.dev"
  shared_secret: "a-random-secret"
```

The skill checks for the YAML file first, then falls back to environment variables.

---

## Discord Bot Setup (prerequisites)

The user needs a Discord bot with the following:

1. A bot application created at https://discord.com/developers/applications.
2. Bot token generated under the Bot settings.
3. Bot invited to the target guild with these permissions:
   - `Send Messages`
   - `Read Message History`
   - `View Channels`
4. Required intents: **Message Content Intent** (must be enabled in the developer portal).

---

## Security Considerations

- **No secrets in the Worker.** The bot token and shared secret never touch Cloudflare's storage. They are passed per-request from the local machine.
- **Shared secret validation** prevents random internet traffic from using the Worker.
- **HTTPS only** — Workers enforce TLS by default.
- **Rate limiting** — The Worker should respect Discord's rate limits and return `429` responses to the caller with the `Retry-After` value so the skill can back off.

---

## Project Structure

```
discord-bridge/
├── docs/
│   ├── spec.md               # this file
│   ├── features/
│   │   ├── skill.md          # skill feature spec
│   │   └── proxy.md          # proxy feature spec
│   └── todos/
│       ├── active            # MVP tasks
│       └── backlog           # nice-to-haves
├── proxy/                    # Cloudflare Worker (stateless proxy)
│   ├── src/
│   │   └── index.ts          # Worker entry point
│   ├── wrangler.toml
│   ├── tsconfig.json
│   └── package.json
├── skills/                   # Claude Code skill definitions
│   ├── discord-post/
│   │   └── SKILL.md
│   ├── discord-activity/
│   │   └── SKILL.md
│   └── discord-discover/
│       └── SKILL.md
├── config.example.yaml       # Example config (committed)
└── .gitignore
```

---

## Open Questions

1. **Thread support depth** — Should the activity endpoint also list threads within a channel, or only fetch messages from a specific thread when given its ID?
2. **Formatting** — Should the Worker do any response shaping, or return raw Discord API responses and let the skill handle formatting?
3. **Multi-guild** — Support multiple guilds from one config, or keep it single-guild for simplicity?
