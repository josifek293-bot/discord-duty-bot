import { formatDuration, timestamp } from "./format.js";

const en = {
  title: "Duty clock",
  panel: "Use the buttons below to go on or off duty.",
  panelReminder: minutes => `Your time is tracked automatically. After ${formatDuration(minutes * 60)} on duty you get a reminder in your DMs.`,
  onDutyNow: count => `Currently on duty: **${count}**`,
  startButton: "Go on duty",
  endButton: "Go off duty",
  started: at => `🟢 You are on duty since ${timestamp(at)}.`,
  alreadyOn: at => `You are already on duty since ${timestamp(at)}.`,
  ended: (seconds, total) => `🔴 Shift ended. Length: **${formatDuration(seconds)}**, total: **${formatDuration(total)}**.`,
  notOn: "You are not on duty.",
  reminderExpired: "That shift has already ended.",
  reminderTitle: "⏰ Still on duty?",
  reminder: (seconds, at) => `You have been on duty for **${formatDuration(seconds)}** (since ${timestamp(at, "f")}).\n\nIf that is right, you can ignore this message. If you forgot to clock out, use the button below.`,
  logStart: (user, at) => `🟢 <@${user}> went on duty at ${timestamp(at, "f")}.`,
  logEnd: (user, seconds, by) => `🔴 <@${user}> went off duty after **${formatDuration(seconds)}**${by ? `, ended by <@${by}>` : ""}.`,
  time: (user, stats) => `<@${user}>: **${formatDuration(stats.totalSeconds)}** in ${stats.shifts} finished shifts.${stats.startedAt ? ` On duty since ${timestamp(stats.startedAt)}.` : ""}`,
  boardTitle: { week: "Leaderboard: last 7 days", month: "Leaderboard: last 30 days", all: "Leaderboard: all time" },
  boardEmpty: "No finished shifts in this period.",
  forcedEnd: (user, seconds) => `Shift of <@${user}> ended after **${formatDuration(seconds)}**.`,
  userNotOn: user => `<@${user}> is not on duty.`,
  error: "Something went wrong, please try again."
};

const cs = {
  title: "Služba",
  panel: "Tlačítky níže se přihlásíte do služby nebo ji ukončíte.",
  panelReminder: minutes => `Čas se měří automaticky. Po ${formatDuration(minutes * 60)} ve službě vám přijde připomínka do soukromé zprávy.`,
  onDutyNow: count => `Aktuálně ve službě: **${count}**`,
  startButton: "Vstoupit do služby",
  endButton: "Odejít ze služby",
  started: at => `🟢 Jste ve službě od ${timestamp(at)}.`,
  alreadyOn: at => `Ve službě už jste, a to od ${timestamp(at)}.`,
  ended: (seconds, total) => `🔴 Služba ukončena. Délka: **${formatDuration(seconds)}**, celkem: **${formatDuration(total)}**.`,
  notOn: "Nejste ve službě.",
  reminderExpired: "Tahle služba už skončila.",
  reminderTitle: "⏰ Jste stále ve službě?",
  reminder: (seconds, at) => `Ve službě jste už **${formatDuration(seconds)}** (od ${timestamp(at, "f")}).\n\nPokud to sedí, nemusíte nic dělat. Jestli jste službu zapomněli vypnout, ukončete ji tlačítkem níže.`,
  logStart: (user, at) => `🟢 <@${user}>: začátek služby ${timestamp(at, "f")}.`,
  logEnd: (user, seconds, by) => `🔴 <@${user}>: konec služby, délka **${formatDuration(seconds)}**${by ? `, ukončil(a) <@${by}>` : ""}.`,
  time: (user, stats) => `<@${user}>: **${formatDuration(stats.totalSeconds)}**, dokončených služeb: ${stats.shifts}.${stats.startedAt ? ` Ve službě od ${timestamp(stats.startedAt)}.` : ""}`,
  boardTitle: { week: "Žebříček: posledních 7 dní", month: "Žebříček: posledních 30 dní", all: "Žebříček: celkem" },
  boardEmpty: "V tomto období není žádná dokončená služba.",
  forcedEnd: (user, seconds) => `Služba <@${user}> ukončena, délka **${formatDuration(seconds)}**.`,
  userNotOn: user => `<@${user}> není ve službě.`,
  error: "Něco se nepovedlo, zkuste to prosím znovu."
};

const all = { en, cs };
export const languages = Object.keys(all);
export const messagesFor = language => all[language];
