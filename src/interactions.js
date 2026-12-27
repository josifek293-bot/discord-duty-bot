import { EmbedBuilder, InteractionContextType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import { formatDuration } from "./format.js";
import { END_ID, START_ID } from "./panel.js";
import { REMINDER_PREFIX } from "./reminders.js";

const guildOnly = name => new SlashCommandBuilder().setName(name).setContexts(InteractionContextType.Guild);

export const commands = [
  guildOnly("dutytime").setDescription("Show time on duty")
    .addUserOption(option => option.setName("user").setDescription("Whose time, yours by default")),
  guildOnly("dutyboard").setDescription("Show who has the most time on duty")
    .addStringOption(option => option.setName("period").setDescription("Last 7 days by default").addChoices(
      { name: "7 days", value: "week" }, { name: "30 days", value: "month" }, { name: "All time", value: "all" })),
  guildOnly("dutyend").setDescription("End someone else's shift")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addUserOption(option => option.setName("user").setDescription("Whose shift").setRequired(true))
].map(command => command.toJSON());

export function createHandler({ store, text, panel, log }) {
  async function start(interaction) {
    const shift = store.start(interaction.user.id);
    if (!shift.changed) return interaction.editReply(text.alreadyOn(shift.startedAt));
    await interaction.editReply(text.started(shift.startedAt));
    await log(text.logStart(interaction.user.id, shift.startedAt));
    await panel.refresh();
  }

  async function end(interaction, shiftId = null) {
    const shift = store.end(interaction.user.id, { shiftId });
    if (shiftId !== null) await interaction.message.edit({ components: [] }).catch(() => {});
    if (!shift.changed) return interaction.editReply(shiftId === null ? text.notOn : text.reminderExpired);
    await interaction.editReply(text.ended(shift.seconds, shift.totalSeconds));
    await log(text.logEnd(interaction.user.id, shift.seconds));
    await panel.refresh();
  }

  const slash = {
    async dutytime(interaction) {
      const user = interaction.options.getUser("user") ?? interaction.user;
      await interaction.editReply(text.time(user.id, store.stats(user.id)));
    },
    async dutyboard(interaction) {
      const period = interaction.options.getString("period") ?? "week";
      const rows = store.leaderboard(period).map((row, index) => `**${index + 1}.** <@${row.userId}> · ${formatDuration(row.seconds)}`);
      await interaction.editReply({ embeds: [new EmbedBuilder().setColor(0x1f4e9e).setTitle(text.boardTitle[period]).setDescription(rows.join("\n") || text.boardEmpty)] });
    },
    async dutyend(interaction) {
      const user = interaction.options.getUser("user", true);
      const shift = store.end(user.id, { endedBy: interaction.user.id });
      if (!shift.changed) return interaction.editReply(text.userNotOn(user.id));
      await interaction.editReply(text.forcedEnd(user.id, shift.seconds));
      await log(text.logEnd(user.id, shift.seconds, interaction.user.id));
      await panel.refresh();
    }
  };

  function actionFor(interaction) {
    if (interaction.isChatInputCommand()) return Object.hasOwn(slash, interaction.commandName) ? slash[interaction.commandName] : null;
    if (!interaction.isButton()) return null;
    if (interaction.customId === START_ID) return start;
    if (interaction.customId === END_ID) return target => end(target);
    if (interaction.customId.startsWith(REMINDER_PREFIX)) return target => end(target, Number(target.customId.slice(REMINDER_PREFIX.length)));
    return null;
  }

  return async function handle(interaction) {
    const action = actionFor(interaction);
    if (!action) return;
    try {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      await action(interaction);
    } catch (error) {
      console.error("Could not handle an interaction:", error);
      await interaction.editReply(text.error).catch(() => {});
    }
  };
}
