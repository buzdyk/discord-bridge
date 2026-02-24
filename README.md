# Discord Bridge

An MCP server that connects Claude Code to Discord — post messages, read channel activity, and discover channels. Runs locally via stdio, calls Discord API directly. No proxy or deployment needed.

![Demo](README.gif)

## Tools

| Tool | Description |
|---|---|
| `discord_post` | Send a message to a channel (with optional thread support) |
| `discord_activity` | Fetch recent messages from a channel |
| `discord_discover` | List text channels in the configured guild |

## Quickstart

### 1. Create a Discord bot

1. Go to https://discord.com/developers/applications and click **New Application**.
2. Under **Bot**, click **Reset Token**, copy it — you'll need it in step 3.
3. Under **Bot**, enable **Message Content Intent**.

### 2. Invite the bot to your server

Open this URL in your browser, replacing `YOUR_CLIENT_ID` with your bot's application ID (found on the **General Information** page):

```
https://discord.com/oauth2/authorize?client_id=YOUR_CLIENT_ID&scope=bot&permissions=309237763136
```

This grants: View Channels, Send Messages, Read Message History, Embed Links, Attach Files, Add Reactions, Create Public Threads, Send Messages in Threads.

Select your server and authorize.

### 3. Build

```bash
make setup && make build
```

Requires Node.js 18+.

### 4. Configure

The `.mcp.json` in this repo registers the server with Claude Code. Copy the example and fill in your values:

```bash
cp .mcp.json.example .mcp.json
```

```json
{
  "mcpServers": {
    "discord-bridge": {
      "command": "node",
      "args": ["dist/index.js"],
      "cwd": ".",
      "env": {
        "DISCORD_GUILD_ID": "<your server id>",
        "DISCORD_BOT_TOKEN": "<your bot token>"
      }
    }
  }
}
```

Alternatively, set the env vars globally in `~/.claude/settings.json` under `"env"` — they'll be available to all projects.

### 5. Use it

Claude Code picks up `.mcp.json` automatically when it opens the project. Use the tools directly in conversation — Claude will call them as needed.

## Project structure

```
├── src/index.ts          # MCP server
├── test/smoke.ts         # Smoke test (MCP client-based)
├── .mcp.json             # MCP server registration
├── docs/                 # Specification and feature docs
└── Makefile              # Dev commands (make help)
```

## Development

```bash
make help          # see all commands
make setup         # install dependencies
make build         # compile TypeScript
make smoke         # end-to-end test (requires env vars + DISCORD_CHANNEL_ID)
```
