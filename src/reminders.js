import { ActionRowBuilder, DiscordAPIError, EmbedBuilder } from "discord.js";
import { endButton } from "./panel.js";

export const REMINDER_PREFIX = "duty:reminder:";

/** Sends one DM per shift that has been running longer than the configured limit. */
export async function sendReminders({ client, store, config, text, now = Date.now }) {
  if (!config.reminderMinutes) return;
  for (const shift of store.dueReminders(config.reminderMinutes * 60_000)) {
    store.setReminded(shift.id, true);
    try {
      const user = await client.users.fetch(shift.userId);
      await user.send({
        embeds: [new EmbedBuilder().setColor(0xf1c40f).setTitle(text.reminderTitle)
          .setDescription(text.reminder((now() - shift.startedAt) / 1000, shift.startedAt))],
        components: [new ActionRowBuilder().addComponents(endButton(text, REMINDER_PREFIX + shift.id))]
      });
    } catch (error) {
      console.error(`Could not remind user ${shift.userId}:`, error.message);
      // Closed DMs will not open by retrying; a dropped connection is worth another try.
      if (!(error instanceof DiscordAPIError)) store.setReminded(shift.id, false);
    }
  }
}
