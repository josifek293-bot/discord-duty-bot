import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, PermissionFlagsBits } from "discord.js";

export const START_ID = "duty:start";
export const END_ID = "duty:end";
const UNKNOWN_MESSAGE = 10008;
const WRITE = ["SendMessages", "SendMessagesInThreads", "CreatePublicThreads", "CreatePrivateThreads"];

export const endButton = (text, customId = END_ID) =>
  new ButtonBuilder().setCustomId(customId).setLabel(text.endButton).setEmoji("🔴").setStyle(ButtonStyle.Danger);

export function panelPayload({ text, title, reminderMinutes, count }) {
  const lines = [text.panel];
  if (reminderMinutes) lines.push(`*${text.panelReminder(reminderMinutes)}*`);
  lines.push(text.onDutyNow(count));
  return {
    embeds: [new EmbedBuilder().setColor(0x1f4e9e).setTitle(title ?? text.title).setDescription(lines.join("\n\n"))],
    components: [new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(START_ID).setLabel(text.startButton).setEmoji("🟢").setStyle(ButtonStyle.Success),
      endButton(text)
    )]
  };
}

/** Keeps exactly one panel message in the channel and edits it when the number of people changes. */
export function createPanel({ client, store, config, text }) {
  let message = null;
  let shown = null;
  let queue = Promise.resolve();

  const isPanel = candidate => candidate.author.id === client.user.id
    && candidate.components.some(row => row.components?.some(component => component.customId === START_ID));

  async function publish() {
    const count = store.countOnDuty();
    if (message && count === shown) return;
    const channel = await client.channels.fetch(config.dutyChannelId);
    const payload = panelPayload({ text, title: config.panelTitle, reminderMinutes: config.reminderMinutes, count });
    message ??= (await channel.messages.fetch({ limit: 100 })).find(isPanel) ?? null;
    if (message) {
      try {
        message = await message.edit(payload);
      } catch (error) {
        if (error.code !== UNKNOWN_MESSAGE) throw error;
        message = null; // Someone deleted the panel, so post a new one.
      }
    }
    message ??= await channel.send(payload);
    shown = count;
  }

  return {
    /** Calls run one after another, so two quick clicks cannot post two panels. */
    refresh() {
      const run = queue.then(publish);
      queue = run.catch(error => console.error("Could not update the duty panel:", error.message));
      return queue;
    },
    async lock() {
      const channel = await client.channels.fetch(config.dutyChannelId);
      const me = channel.guild.members.me ?? await channel.guild.members.fetchMe();
      // The bot grants itself access first so that it cannot lock itself out.
      if (!me.permissions.has(PermissionFlagsBits.Administrator)) {
        await channel.permissionOverwrites.edit(me, { ViewChannel: true, SendMessages: true, EmbedLinks: true, ReadMessageHistory: true });
      }
      await channel.permissionOverwrites.edit(channel.guild.roles.everyone, Object.fromEntries(WRITE.map(name => [name, false])));
    }
  };
}
