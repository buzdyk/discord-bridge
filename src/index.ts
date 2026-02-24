import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { readFileSync } from "node:fs";

const DISCORD_API = "https://discord.com/api/v10";

// --- Config ---

const MODE = (process.env.DISCORD_MODE || "local") as "local" | "proxy";
const GUILD_ID = process.env.DISCORD_GUILD_ID;

if (!GUILD_ID) {
  console.error("error: DISCORD_GUILD_ID is not set");
  process.exit(1);
}

if (MODE === "local") {
  if (!process.env.DISCORD_BOT_TOKEN) {
    console.error("error: DISCORD_BOT_TOKEN is not set (required for local mode)");
    process.exit(1);
  }
} else if (MODE === "proxy") {
  if (!process.env.DISCORD_PROXY_URL) {
    console.error("error: DISCORD_PROXY_URL is not set (required for proxy mode)");
    process.exit(1);
  }
  if (!process.env.DISCORD_PROXY_SECRET) {
    console.error("error: DISCORD_PROXY_SECRET is not set (required for proxy mode)");
    process.exit(1);
  }
} else {
  console.error(`error: unknown DISCORD_MODE "${MODE}" (expected "local" or "proxy")`);
  process.exit(1);
}

const BOT_TOKEN = process.env.DISCORD_BOT_TOKEN;
const PROXY_URL = process.env.DISCORD_PROXY_URL?.replace(/\/$/, "");
const PROXY_SECRET = process.env.DISCORD_PROXY_SECRET;

// --- Discord API transport layer ---

async function discordLocal(path: string, init?: RequestInit): Promise<Response> {
  return fetch(`${DISCORD_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bot ${BOT_TOKEN}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
}

async function discordProxy(path: string, init?: RequestInit): Promise<Response> {
  return fetch(`${PROXY_URL}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${PROXY_SECRET}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
}

const discord = MODE === "proxy" ? discordProxy : discordLocal;

// --- Proxy-aware path builders ---
// In local mode, we call Discord API paths directly.
// In proxy mode, we call our proxy endpoints which forward to Discord.

function messagesPath(channelId: string): string {
  if (MODE === "proxy") return `/api/messages?channel_id=${channelId}`;
  return `/channels/${channelId}/messages`;
}

function activityPath(channelId: string, limit: number, before?: string): string {
  if (MODE === "proxy") {
    const params = new URLSearchParams({ channel_id: channelId, limit: String(limit) });
    if (before) params.set("before", before);
    return `/api/activity?${params}`;
  }
  const params = new URLSearchParams({ limit: String(limit) });
  if (before) params.set("before", before);
  return `/channels/${channelId}/messages?${params}`;
}

function channelsPath(): string {
  if (MODE === "proxy") return `/api/channels?guild_id=${GUILD_ID}`;
  return `/guilds/${GUILD_ID}/channels`;
}

function reactPath(channelId: string, messageId: string, emoji: string): string {
  if (MODE === "proxy") {
    const params = new URLSearchParams({ channel_id: channelId, message_id: messageId, emoji });
    return `/api/react?${params}`;
  }
  return `/channels/${channelId}/messages/${messageId}/reactions/${encodeURIComponent(emoji)}/@me`;
}

// --- File attachment helper ---

async function postWithAttachment(channelId: string, content: string, filePath: string): Promise<Response> {
  const fileData = readFileSync(filePath);
  const fileName = filePath.split("/").pop() || "file";

  const form = new FormData();
  form.append("payload_json", JSON.stringify({ content }));
  form.append("files[0]", new Blob([fileData]), fileName);

  const path = messagesPath(channelId);
  const authHeader =
    MODE === "proxy"
      ? { Authorization: `Bearer ${PROXY_SECRET}` }
      : { Authorization: `Bot ${BOT_TOKEN}` };

  const url = MODE === "proxy" ? `${PROXY_URL}${path}` : `${DISCORD_API}${path}`;

  return fetch(url, {
    method: "POST",
    headers: authHeader,
    body: form,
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
    file_path: z.string().optional().describe("Absolute path to a local file to attach"),
  },
  async ({ channel_id, content, thread_id, file_path }) => {
    const target = thread_id || channel_id;

    let res: Response;
    if (file_path) {
      res = await postWithAttachment(target, content, file_path);
    } else {
      res = await discord(messagesPath(target), {
        method: "POST",
        body: JSON.stringify({ content }),
      });
    }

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
    const res = await discord(activityPath(channel_id, limit, before));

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
    const res = await discord(channelsPath());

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

// Tool: discord_react
server.tool(
  "discord_react",
  "Add an emoji reaction to a message",
  {
    channel_id: z.string().describe("The channel ID the message is in"),
    message_id: z.string().describe("The message ID to react to"),
    emoji: z.string().describe("Emoji to react with (e.g. unicode emoji like \u2764\ufe0f, or custom format name:id)"),
  },
  async ({ channel_id, message_id, emoji }) => {
    const res = await discord(reactPath(channel_id, message_id, emoji), {
      method: "PUT",
    });

    if (!res.ok) {
      const err = await res.text();
      return { content: [{ type: "text", text: `Discord API error (${res.status}): ${err}` }], isError: true };
    }

    return { content: [{ type: "text", text: `Reaction ${emoji} added` }] };
  },
);

// --- Start ---

const transport = new StdioServerTransport();
await server.connect(transport);
