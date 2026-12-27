import { languages } from "./messages.js";

const isId = value => /^\d{17,20}$/.test(value);

/** Reads settings from environment variables and reports every problem at once. */
export function readConfig(env) {
  const text = name => (env[name] ?? "").trim();
  const problems = [];

  const token = text("DISCORD_TOKEN");
  if (!token) problems.push("DISCORD_TOKEN is missing.");

  const dutyChannelId = text("DUTY_CHANNEL_ID");
  if (!isId(dutyChannelId)) problems.push("DUTY_CHANNEL_ID must be a Discord channel ID.");

  const logChannelId = text("LOG_CHANNEL_ID") || null;
  if (logChannelId && !isId(logChannelId)) problems.push("LOG_CHANNEL_ID must be a Discord channel ID or empty.");

  const language = text("LANGUAGE") || "en";
  if (!languages.includes(language)) problems.push(`LANGUAGE must be one of: ${languages.join(", ")}.`);

  const reminderMinutes = Number(text("REMINDER_MINUTES") || 120);
  if (!Number.isInteger(reminderMinutes) || reminderMinutes < 0) problems.push("REMINDER_MINUTES must be a whole number, 0 or more.");

  if (problems.length) throw new Error(`Check your .env file:\n- ${problems.join("\n- ")}`);
  return {
    token,
    dutyChannelId,
    logChannelId,
    language,
    reminderMinutes,
    panelTitle: text("PANEL_TITLE") || null,
    lockChannel: text("LOCK_CHANNEL").toLowerCase() === "true",
    databasePath: text("DATABASE_PATH") || "data/duty.sqlite"
  };
}
