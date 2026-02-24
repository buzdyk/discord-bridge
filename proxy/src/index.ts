const DISCORD_API = "https://discord.com/api/v10";

interface Env {
  SHARED_SECRET: string;
  DISCORD_BOT_TOKEN: string;
}

function unauthorized(): Response {
  return new Response("Unauthorized", { status: 401 });
}

function badRequest(msg: string): Response {
  return new Response(msg, { status: 400 });
}

function authenticate(request: Request, env: Env): boolean {
  const auth = request.headers.get("Authorization");
  return auth === `Bearer ${env.SHARED_SECRET}`;
}

async function discordFetch(path: string, token: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(`${DISCORD_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bot ${token}`,
      ...init?.headers,
    },
  });
  // Forward Discord's response as-is
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers: {
      "Content-Type": res.headers.get("Content-Type") || "application/json",
    },
  });
}

// POST /api/messages?channel_id=...
async function handleMessages(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const channelId = url.searchParams.get("channel_id");
  if (!channelId) return badRequest("missing channel_id");

  const contentType = request.headers.get("Content-Type") || "";

  if (contentType.includes("multipart/form-data")) {
    // Forward multipart as-is to Discord
    const body = await request.arrayBuffer();
    return discordFetch(`/channels/${channelId}/messages`, env.DISCORD_BOT_TOKEN, {
      method: "POST",
      headers: { "Content-Type": contentType },
      body,
    });
  }

  // JSON body
  const body = await request.text();
  return discordFetch(`/channels/${channelId}/messages`, env.DISCORD_BOT_TOKEN, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
}

// GET /api/activity?channel_id=...&limit=...&before=...
async function handleActivity(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const channelId = url.searchParams.get("channel_id");
  if (!channelId) return badRequest("missing channel_id");

  const params = new URLSearchParams();
  const limit = url.searchParams.get("limit");
  if (limit) params.set("limit", limit);
  const before = url.searchParams.get("before");
  if (before) params.set("before", before);

  return discordFetch(`/channels/${channelId}/messages?${params}`, env.DISCORD_BOT_TOKEN);
}

// GET /api/channels?guild_id=...
async function handleChannels(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const guildId = url.searchParams.get("guild_id");
  if (!guildId) return badRequest("missing guild_id");

  return discordFetch(`/guilds/${guildId}/channels`, env.DISCORD_BOT_TOKEN);
}

// PUT /api/react?channel_id=...&message_id=...&emoji=...
async function handleReact(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const channelId = url.searchParams.get("channel_id");
  const messageId = url.searchParams.get("message_id");
  const emoji = url.searchParams.get("emoji");
  if (!channelId || !messageId || !emoji) return badRequest("missing channel_id, message_id, or emoji");

  return discordFetch(
    `/channels/${channelId}/messages/${messageId}/reactions/${encodeURIComponent(emoji)}/@me`,
    env.DISCORD_BOT_TOKEN,
    { method: "PUT" },
  );
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (!authenticate(request, env)) return unauthorized();

    const url = new URL(request.url);
    const { pathname } = url;
    const method = request.method;

    if (method === "POST" && pathname === "/api/messages") return handleMessages(request, env);
    if (method === "GET" && pathname === "/api/activity") return handleActivity(request, env);
    if (method === "GET" && pathname === "/api/channels") return handleChannels(request, env);
    if (method === "PUT" && pathname === "/api/react") return handleReact(request, env);

    return new Response("Not Found", { status: 404 });
  },
};
