# Claude Skill

The local side of Discord Poster. Runs inside Claude Code and provides the user-facing commands.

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

### Channel discovery (planned)

List available channels by name and ID so you don't need to look them up manually. Usable as a lookup step before posting or reading activity.

## Configuration

All secrets and preferences live on the user's machine.

- Primary format: YAML (`config.yaml`, gitignored).
- Fallback: environment variables for CI or minimal setups.
- Values: Discord bot token, guild ID, proxy URL, shared secret.
- Example config committed to the repo for easy onboarding.

The skill loads config, constructs requests to the proxy, and formats responses for display in the conversation.
