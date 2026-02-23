# Discord Bridge

Claude Code skills for interacting with Discord — post messages, read channel activity, and discover servers/channels. All through a stateless proxy that keeps your tokens local.

## Why

Discord is where your community talks. This lets you participate from Claude Code without switching context — check what's happening, reply, or post updates directly from your terminal.

## What

Three Claude Code skills backed by a Cloudflare Worker proxy:

| Skill | Description |
|---|---|
| `/discord-post` | Send a message to a channel |
| `/discord-activity` | Read recent messages from a channel |
| `/discord-discover` | List available guilds and channels |

The proxy is a thin, stateless relay — it forwards requests to Discord's API and returns shaped responses. No secrets are stored on the server. See [docs/features/](docs/features/) for details.

## Quickstart

### 1. Discord bot

- Create a bot at https://discord.com/developers/applications
- Under **Bot**, generate a token and copy it
- Under **Bot**, enable **Message Content Intent**
- Under **OAuth2 → URL Generator**:
  - Scopes: `bot`
  - Bot permissions integer: `446676978752`
    - View Channels, Send Messages, Read Message History, Embed Links, Attach Files, Create Public Threads, Send Messages in Threads, Add Reactions, Use External Emojis, Use External Stickers
  - Copy the generated URL, open it in a browser, and select your server

### 2. Deploy the proxy

```bash
cd proxy
npm install
npx wrangler login
npx wrangler deploy
npx wrangler secret put SHARED_SECRET  # type a random string
```

Note the deployed URL from the output.

### 3. Configure environment variables

Add to `~/.claude/settings.json`:

```json
{
  "env": {
    "DISCORD_PROXY_URL": "https://discord-bridge-proxy.<your-subdomain>.workers.dev",
    "DISCORD_PROXY_SECRET": "<the shared secret you just set>",
    "DISCORD_BOT_TOKEN": "<your bot token>"
  }
}
```

### 4. Install the skills

```bash
ln -s "$(pwd)/skills/"* ~/.claude/skills/
```

### 5. Use it

```
/discord-discover          # see available channels
/discord-activity          # read recent messages
/discord-post              # send a message
```

## Project structure

```
├── skills/               # Claude Code skill definitions
│   ├── discord-post/
│   ├── discord-activity/
│   └── discord-discover/
├── proxy/                # Cloudflare Worker (stateless proxy)
├── test/                 # Smoke test
├── docs/
│   ├── spec.md           # Full technical specification
│   ├── features/         # Feature descriptions by service
│   └── todos/            # Active and backlog task tracking
└── Makefile              # Dev commands (make help)
```

## Development

```bash
make help          # see all commands
make setup         # install dependencies
make proxy-dev     # run proxy locally
make smoke         # end-to-end test (requires env vars)
```
