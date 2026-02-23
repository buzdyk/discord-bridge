const DISCORD_API = "https://discord.com/api/v10";

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    // Auth: validate shared secret
    const authHeader = request.headers.get("Authorization");
    if (!env.SHARED_SECRET || authHeader !== `Bearer ${env.SHARED_SECRET}`) {
      return json({ error: "unauthorized" }, 401);
    }

    const botToken = request.headers.get("X-Discord-Bot-Token");
    if (!botToken) {
      return json({ error: "missing X-Discord-Bot-Token header" }, 400);
    }

    const url = new URL(request.url);
    const method = request.method;

    if (method === "POST" && url.pathname === "/api/messages") {
      return handlePostMessage(request, botToken);
    }

    if (method === "GET" && url.pathname === "/api/activity") {
      return handleGetActivity(url, botToken);
    }

    if (method === "GET" && url.pathname === "/api/guilds") {
      return handleGetGuilds(botToken);
    }

    if (method === "GET" && url.pathname === "/api/channels") {
      return handleGetChannels(url, botToken);
    }

    return json({ error: "not found" }, 404);
  },
} satisfies ExportedHandler<Env>;

async function handlePostMessage(request: Request, botToken: string): Promise<Response> {
  let body: { channel_id?: string; content?: string; thread_id?: string };
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid JSON body" }, 400);
  }

  if (!body.channel_id || !body.content) {
    return json({ error: "channel_id and content are required" }, 400);
  }

  const targetChannel = body.thread_id || body.channel_id;
  const discordRes = await discord(`/channels/${targetChannel}/messages`, botToken, {
    method: "POST",
    body: JSON.stringify({ content: body.content }),
  });

  if (!discordRes.ok) {
    const err = await discordRes.text();
    return json({ error: "discord API error", status: discordRes.status, detail: err }, discordRes.status);
  }

  const msg = await discordRes.json();
  return json(msg, 201);
}

async function handleGetActivity(url: URL, botToken: string): Promise<Response> {
  const channelId = url.searchParams.get("channel_id");
  if (!channelId) {
    return json({ error: "channel_id is required" }, 400);
  }

  const limit = Math.min(Number(url.searchParams.get("limit")) || 50, 100);
  const params = new URLSearchParams({ limit: String(limit) });
  const before = url.searchParams.get("before");
  if (before) params.set("before", before);

  const discordRes = await discord(`/channels/${channelId}/messages?${params}`, botToken);

  if (!discordRes.ok) {
    const err = await discordRes.text();
    return json({ error: "discord API error", status: discordRes.status, detail: err }, discordRes.status);
  }

  const raw: DiscordMessage[] = await discordRes.json();

  const messages = raw.map((m) => ({
    id: m.id,
    author: m.author.username,
    content: m.content,
    timestamp: m.timestamp,
  }));

  return json({ channel_id: channelId, messages });
}

async function handleGetGuilds(botToken: string): Promise<Response> {
  const discordRes = await discord("/users/@me/guilds", botToken);

  if (!discordRes.ok) {
    const err = await discordRes.text();
    return json({ error: "discord API error", status: discordRes.status, detail: err }, discordRes.status);
  }

  const raw: { id: string; name: string; icon: string | null }[] = await discordRes.json();

  const guilds = raw.map((g) => ({
    id: g.id,
    name: g.name,
  }));

  return json({ guilds });
}

async function handleGetChannels(url: URL, botToken: string): Promise<Response> {
  const guildId = url.searchParams.get("guild_id");
  if (!guildId) {
    return json({ error: "guild_id is required" }, 400);
  }

  const discordRes = await discord(`/guilds/${guildId}/channels`, botToken);

  if (!discordRes.ok) {
    const err = await discordRes.text();
    return json({ error: "discord API error", status: discordRes.status, detail: err }, discordRes.status);
  }

  const raw: { id: string; name: string; type: number }[] = await discordRes.json();

  // type 0 = text, 2 = voice, 5 = announcement, 15 = forum
  const channels = raw
    .filter((c) => c.type === 0 || c.type === 5)
    .map((c) => ({
      id: c.id,
      name: c.name,
      type: c.type === 0 ? "text" : "announcement",
    }));

  return json({ guild_id: guildId, channels });
}

async function discord(path: string, botToken: string, init?: RequestInit): Promise<globalThis.Response> {
  return fetch(`${DISCORD_API}${path}`, {
    ...init,
    headers: {
      "Authorization": `Bot ${botToken}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

interface Env {
  SHARED_SECRET: string;
}

interface DiscordMessage {
  id: string;
  author: { username: string };
  content: string;
  timestamp: string;
}
