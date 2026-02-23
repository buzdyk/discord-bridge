# Claude Skill

The local side of Discord Bridge. Runs inside Claude Code and provides the user-facing commands.

## Commands

### `/discord-post`

Compose and send a message to a Discord channel.

- Specify target by channel ID (MVP) or channel name (later).
- Post to threads within a channel.
- Plain text content. Rich embeds later.
- Confirmation shown after successful post (message link, timestamp).

### `/discord-activity`

Fetch and display recent messages from a channel.

- Returns messages with author, content, and timestamp.
- Formatted as a readable digest — not raw JSON.
- Paginate backward through history to go further back.

### Discovery

List guilds and channels the bot has access to.

- Guilds fetched via `/api/guilds`, channels via `/api/channels`.
- Results cached locally in `~/.claude/discord-bridge/guilds.json` and `~/.claude/discord-bridge/channels.json`.
- Cache is auto-populated on first use, refreshable on demand.
- Enables referring to channels by name instead of ID.

## Configuration

All secrets and preferences live on the user's machine via environment variables.

- `DISCORD_PROXY_URL` — proxy base URL
- `DISCORD_PROXY_SECRET` — shared secret for proxy auth
- `DISCORD_BOT_TOKEN` — Discord bot token
- `DISCORD_CHANNEL_ID` — default channel ID

The skill reads env vars, constructs requests to the proxy, and formats responses for display in the conversation.
