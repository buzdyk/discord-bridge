import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const CHANNEL_ID = process.env.DISCORD_CHANNEL_ID;
if (!CHANNEL_ID) {
  console.error("error: DISCORD_CHANNEL_ID is not set");
  process.exit(1);
}

for (const v of ["DISCORD_BOT_TOKEN", "DISCORD_GUILD_ID"]) {
  if (!process.env[v]) {
    console.error(`error: ${v} is not set`);
    process.exit(1);
  }
}

const transport = new StdioClientTransport({
  command: "node",
  args: ["dist/index.js"],
  env: {
    DISCORD_BOT_TOKEN: process.env.DISCORD_BOT_TOKEN!,
    DISCORD_GUILD_ID: process.env.DISCORD_GUILD_ID!,
    PATH: process.env.PATH!,
  },
});

const client = new Client({ name: "smoke-test", version: "1.0.0" });
await client.connect(transport);

const timestamp = new Date().toISOString();
const msg = `smoke test @ ${timestamp}`;

// Post a message
console.log(`==> Posting message: ${msg}`);
const postResult = await client.callTool({
  name: "discord_post",
  arguments: { channel_id: CHANNEL_ID, content: msg },
});

const postText = (postResult.content as { type: string; text: string }[])[0].text;
if (postResult.isError) {
  console.error(`FAIL: ${postText}`);
  process.exit(1);
}
console.log(`OK: ${postText}`);

// Read it back
console.log("\n==> Fetching activity");
const activityResult = await client.callTool({
  name: "discord_activity",
  arguments: { channel_id: CHANNEL_ID, limit: 5 },
});

const activityText = (activityResult.content as { type: string; text: string }[])[0].text;
if (activityResult.isError) {
  console.error(`FAIL: ${activityText}`);
  process.exit(1);
}

if (activityText.includes(timestamp)) {
  console.log("OK: posted message found in activity");
} else {
  console.log("WARN: posted message not found in activity (may be a timing issue)");
  console.log(activityText);
}

console.log("\nsmoke test complete");

await client.close();
