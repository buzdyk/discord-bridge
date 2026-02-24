# MCP Server

A local process that connects Claude Code to Discord over stdio via the Model Context Protocol. Calls the Discord REST API directly — no proxy or intermediary.

## Tools

**`discord_post`** — Post a message to a channel. Supports `thread_id` for thread replies and `file_path` for local file attachments (uploaded via multipart form).

**`discord_activity`** — Fetch recent messages from a channel. Returns `{ id, author, content, timestamp }` for each message. Supports `before` param for backward pagination.

**`discord_discover`** — List text and announcement channels in the configured guild.

## How it works

- Reads `DISCORD_BOT_TOKEN` and `DISCORD_GUILD_ID` from the environment.
- Calls the Discord REST API (`https://discord.com/api/v10`) directly.
- Registered via `.mcp.json` in the project root.

## Configuration

| Variable | Description |
|---|---|
| `DISCORD_BOT_TOKEN` | Discord bot token |
| `DISCORD_GUILD_ID` | Target guild ID |

Set via `~/.claude/settings.json` or in the project's `.mcp.json`, which also registers the server with Claude Code:

```json
{
  "mcpServers": {
    "discord-bridge": {
      "command": "node",
      "args": ["dist/index.js"],
      "cwd": ".",
      "env": {
        "DISCORD_GUILD_ID": "<guild id>",
        "DISCORD_BOT_TOKEN": "<bot token>"
      }
    }
  }
}
```
