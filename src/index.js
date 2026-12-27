import { existsSync } from "node:fs";
import { Client, Events, GatewayIntentBits } from "discord.js";
import { readConfig } from "./config.js";
import { commands, createHandler } from "./interactions.js";
import { messagesFor } from "./messages.js";
import { createPanel } from "./panel.js";
import { sendReminders } from "./reminders.js";
import { openStore } from "./store.js";

if (existsSync(".env")) process.loadEnvFile(".env");

let config;
try {
  config = readConfig(process.env);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const text = messagesFor(config.language);
const store = openStore(config.databasePath);
const client = new Client({ intents: [GatewayIntentBits.Guilds], allowedMentions: { parse: [] } });
const panel = createPanel({ client, store, config, text });

async function log(content) {
  if (!config.logChannelId) return;
  try {
    await (await client.channels.fetch(config.logChannelId)).send(content);
  } catch (error) {
    console.error("Could not write to the log channel:", error.message);
  }
}

client.on(Events.InteractionCreate, createHandler({ store, text, panel, log }));
client.on(Events.Error, error => console.error("Discord client error:", error.message));

client.once(Events.ClientReady, async () => {
  console.log(`Logged in as ${client.user.tag}.`);
  try {
    const { guild } = await client.channels.fetch(config.dutyChannelId);
    await guild.commands.set(commands);
  } catch (error) {
    console.error("Could not register the commands:", error.message);
  }
  if (config.lockChannel) await panel.lock().catch(error => console.error("Could not lock the duty channel:", error.message));
  await panel.refresh();

  const remind = () => sendReminders({ client, store, config, text }).catch(error => console.error("Reminder check failed:", error.message));
  await remind();
  setInterval(remind, 60_000);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, async () => {
    await client.destroy();
    store.close();
    process.exit(0);
  });
}

await client.login(config.token);
