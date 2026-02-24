import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const DISCORD_API = "https://discord.com/api/v10";

const BOT_TOKEN = process.env.DISCORD_BOT_TOKEN;
const GUILD_ID = process.env.DISCORD_GUILD_ID;

if (!BOT_TOKEN) {
  console.error("error: DISCORD_BOT_TOKEN is not set");
  process.exit(1);
}
if (!GUILD_ID) {
  console.error("error: DISCORD_GUILD_ID is not set");
  process.exit(1);
}

// --- Discord API helper ---

async function discord(path: string, init?: RequestInit): Promise<Response> {
  return fetch(`${DISCORD_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bot ${BOT_TOKEN}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
}

// --- MCP Server ---

const server = new McpServer({
  name: "discord-bridge",
  version: "1.0.0",
});

// Tool: discord_post
server.tool(
  "discord_post",
  "Post a message to a Discord channel",
  {
    channel_id: z.string().describe("The channel ID to post to"),
    content: z.string().describe("The message content"),
    thread_id: z.string().optional().describe("Optional thread ID to post within"),
  },
  async ({ channel_id, content, thread_id }) => {
    const target = thread_id || channel_id;
    const res = await discord(`/channels/${target}/messages`, {
      method: "POST",
      body: JSON.stringify({ content }),
    });

    if (!res.ok) {
      const err = await res.text();
      return { content: [{ type: "text", text: `Discord API error (${res.status}): ${err}` }], isError: true };
    }

    const msg = (await res.json()) as { id: string };
    return { content: [{ type: "text", text: `Message posted (id: ${msg.id})` }] };
  },
);

// Tool: discord_activity
server.tool(
  "discord_activity",
  "Fetch recent messages from a Discord channel",
  {
    channel_id: z.string().describe("The channel ID to fetch messages from"),
    limit: z.number().min(1).max(100).default(50).describe("Number of messages to fetch (1-100, default 50)"),
    before: z.string().optional().describe("Fetch messages before this message ID (for pagination)"),
  },
  async ({ channel_id, limit, before }) => {
    const params = new URLSearchParams({ limit: String(limit) });
    if (before) params.set("before", before);

    const res = await discord(`/channels/${channel_id}/messages?${params}`);

    if (!res.ok) {
      const err = await res.text();
      return { content: [{ type: "text", text: `Discord API error (${res.status}): ${err}` }], isError: true };
    }

    const raw = (await res.json()) as { id: string; author: { username: string }; content: string; timestamp: string }[];

    const messages = raw.map((m) => ({
      id: m.id,
      author: m.author.username,
      content: m.content,
      timestamp: m.timestamp,
    }));

    return { content: [{ type: "text", text: JSON.stringify({ channel_id, messages }, null, 2) }] };
  },
);

// Tool: discord_discover
server.tool(
  "discord_discover",
  "List text channels in the configured Discord guild",
  {},
  async () => {
    const res = await discord(`/guilds/${GUILD_ID}/channels`);

    if (!res.ok) {
      const err = await res.text();
      return { content: [{ type: "text", text: `Discord API error (${res.status}): ${err}` }], isError: true };
    }

    const raw = (await res.json()) as { id: string; name: string; type: number }[];

    const channels = raw
      .filter((c) => c.type === 0 || c.type === 5)
      .map((c) => ({
        id: c.id,
        name: c.name,
        type: c.type === 0 ? "text" : "announcement",
      }));

    return { content: [{ type: "text", text: JSON.stringify({ guild_id: GUILD_ID, channels }, null, 2) }] };
  },
);

// --- Start ---

const transport = new StdioServerTransport();
await server.connect(transport);
