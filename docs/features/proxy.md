# Proxy

A stateless intermediary between the Claude skill and the Discord API. Currently deployed as a Cloudflare Worker.

## Role

- Receives requests from the skill, forwards them to the Discord API, returns responses.
- Stores nothing — no secrets, no state, no database.
- Shapes Discord API responses into a consistent, minimal format the skill can rely on.

## Authentication

Every request must include two headers:

- `Authorization: Bearer <shared_secret>` — gates access to the proxy. The proxy validates this before doing anything.
- `X-Discord-Bot-Token: <bot_token>` — forwarded to Discord as `Authorization: Bot <token>`. Never stored.

## Endpoints

### `POST /api/messages`

Send a message to a Discord channel. Accepts `channel_id`, `content`, and optional `thread_id`.

### `GET /api/activity`

Fetch recent messages from a channel. Accepts `channel_id`, optional `limit` (default 50, max 100), and optional `before` for pagination.

### `GET /api/guilds`

List guilds the bot is a member of. Returns `{ guilds: [{ id, name }] }`.

### `GET /api/channels`

List text channels in a guild. Accepts `guild_id`. Returns `{ guild_id, channels: [{ id, name, type }] }`.

## Security

- Zero secrets at rest. Bot token and shared secret travel per-request over HTTPS.
- Shared secret prevents unauthorized use of the deployed endpoint.
- HTTPS enforced end-to-end (Workers default + Discord API).
- Discord rate limits respected and surfaced to the caller.

## Deployment

- `wrangler deploy` — single command.
- Runs on Cloudflare's free tier (~100k requests/day).
- Stateless by design, sub-millisecond cold starts.
