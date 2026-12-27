import assert from "node:assert/strict";
import { test } from "node:test";
import { readConfig } from "../src/config.js";
import { formatDuration } from "../src/format.js";
import { commands, createHandler } from "../src/interactions.js";
import { languages, messagesFor } from "../src/messages.js";
import { createPanel, END_ID, START_ID } from "../src/panel.js";
import { REMINDER_PREFIX, sendReminders } from "../src/reminders.js";
import { openStore } from "../src/store.js";

const text = messagesFor("en");
const ID = "123456789012345678";

function setup() {
  const clock = { now: 1_800_000_000_000 };
  const store = openStore(":memory:", () => clock.now);
  const logs = [];
  let refreshes = 0;
  const handle = createHandler({ store, text, log: async line => logs.push(line), panel: { refresh: async () => { refreshes++; } } });
  const click = async (customId, user = "a", extra = {}) => {
    const replies = [];
    await handle({
      customId, user: { id: user }, message: { edit: async () => {} },
      isButton: () => true, isChatInputCommand: () => false,
      deferReply: async () => {}, editReply: async reply => { replies.push(reply); }, ...extra
    });
    return replies.at(-1);
  };
  const slash = (commandName, user, options) => click(undefined, user, {
    commandName, isButton: () => false, isChatInputCommand: () => true,
    options: { getUser: name => options[name] ?? null, getString: name => options[name] ?? null }
  });
  return { clock, store, logs, click, slash, refreshes: () => refreshes };
}

test("the buttons start and end a shift, write the log and refresh the panel", async () => {
  const bot = setup();
  assert.match(await bot.click(START_ID), /You are on duty/);
  assert.match(await bot.click(START_ID), /already on duty/);
  bot.clock.now += 3_600_000;
  assert.match(await bot.click(END_ID), /Length: \*\*1 h\*\*/);
  assert.equal(await bot.click(END_ID), text.notOn);
  assert.equal(bot.logs.length, 2);
  assert.equal(bot.refreshes(), 2);
});

test("the reminder button ends only its own shift", async () => {
  const bot = setup();
  bot.store.start("a");
  const [shift] = bot.store.dueReminders(0);
  assert.equal(await bot.click(`${REMINDER_PREFIX}${shift.id + 1}`), text.reminderExpired);
  assert.match(await bot.click(REMINDER_PREFIX + shift.id), /Shift ended/);
});

test("slash commands show time, the leaderboard and end someone's shift", async () => {
  const bot = setup();
  bot.store.start("a");
  bot.clock.now += 120_000;
  assert.match(await bot.slash("dutyend", "boss", { user: { id: "a" } }), /2 min/);
  assert.match(bot.logs[0], /ended by <@boss>/);
  assert.match(await bot.slash("dutytime", "a", {}), /\*\*2 min\*\* in 1/);
  assert.match((await bot.slash("dutyboard", "a", {})).embeds[0].data.description, /<@a> · 2 min/);
});

test("only managers get the command that ends other people's shifts", () => {
  assert.ok(commands.find(command => command.name === "dutyend").default_member_permissions);
});

test("a failure is reported to the user", async t => {
  t.mock.method(console, "error", () => {});
  const bot = setup();
  bot.store.start = () => { throw new Error("disk full"); };
  assert.equal(await bot.click(START_ID), text.error);
});

test("a lost connection is retried, closed DMs are not", async t => {
  t.mock.method(console, "error", () => {});
  const { DiscordAPIError } = await import("discord.js");
  const bot = setup();
  bot.store.start("a");
  bot.clock.now += 121 * 60_000;
  let error = new Error("socket closed");
  const sent = [];
  const run = () => sendReminders({
    store: bot.store, text, config: { reminderMinutes: 120 }, now: () => bot.clock.now,
    client: { users: { fetch: async () => ({ send: async message => { if (error) throw error; sent.push(message); } }) } }
  });
  await run();
  assert.equal(bot.store.dueReminders(120 * 60_000).length, 1);
  error = new DiscordAPIError({ code: 50007, message: "Cannot send messages to this user" }, 50007, 403, "POST", "", {});
  await run();
  assert.equal(bot.store.dueReminders(120 * 60_000).length, 0);
  error = null;
  await run();
  assert.equal(sent.length, 0);
});

test("the panel is posted once, edited on change and replaced when deleted", async () => {
  const store = openStore(":memory:");
  const posted = [];
  let deleted = false;
  const make = payload => ({ payload, edit: async next => { if (deleted) { deleted = false; throw Object.assign(new Error("gone"), { code: 10008 }); } posted.at(-1).payload = next; return posted.at(-1); } });
  const channel = { messages: { fetch: async () => [] }, send: async payload => { posted.push(make(payload)); return posted.at(-1); } };
  const panel = createPanel({ client: { user: { id: "bot" }, channels: { fetch: async () => channel } }, store, text, config: { dutyChannelId: ID, reminderMinutes: 120, panelTitle: "Night shift" } });
  await Promise.all([panel.refresh(), panel.refresh()]);
  assert.equal(posted.length, 1);
  assert.equal(posted[0].payload.embeds[0].data.title, "Night shift");
  store.start("a");
  await panel.refresh();
  assert.equal(posted.length, 1);
  assert.match(posted[0].payload.embeds[0].data.description, /\*\*1\*\*/);
  deleted = true;
  store.end("a");
  await panel.refresh();
  assert.equal(posted.length, 2);
});

test("settings are checked and problems are listed together", () => {
  assert.throws(() => readConfig({ LANGUAGE: "xx", REMINDER_MINUTES: "soon" }), error =>
    ["DISCORD_TOKEN", "DUTY_CHANNEL_ID", "LANGUAGE", "REMINDER_MINUTES"].every(name => error.message.includes(name)));
  const config = readConfig({ DISCORD_TOKEN: "x", DUTY_CHANNEL_ID: ID, REMINDER_MINUTES: "0" });
  assert.equal(config.reminderMinutes, 0);
  assert.equal(config.logChannelId, null);
});

test("every language has the same texts", () => {
  const keys = Object.keys(text).sort();
  for (const language of languages) assert.deepEqual(Object.keys(messagesFor(language)).sort(), keys);
});

test("durations are readable", () => {
  assert.deepEqual([0, 59, 60, 3600, 5400, 90_061].map(formatDuration), ["0 s", "59 s", "1 min", "1 h", "1 h 30 min", "25 h 1 min"]);
});
