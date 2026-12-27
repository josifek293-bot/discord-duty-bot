# Discord Duty Bot

A small self-hosted duty clock for roleplay communities (police, EMS, mechanics and so on). Members go on and off duty with two buttons, and the bot keeps track of their time.

[Česky](README.cs.md)

## What it does

- **Button panel** in one channel, showing how many people are on duty right now
- **Shift history** in a single SQLite file, so no database server is needed
- **Reminder in DMs** when a shift runs for too long, with a button that ends it
- **Leaderboard** for the last 7 days, 30 days or all time
- **Log channel** with the start and end of every shift (optional)
- **English and Czech** texts

## Commands

| Command | Who | What |
| --- | --- | --- |
| `/dutytime [user]` | everyone | Time on duty and number of shifts |
| `/dutyboard [period]` | everyone | Leaderboard of finished shifts |
| `/dutyend user` | Manage Server | Ends someone else's shift |

You can change who may use each command in Server Settings → Integrations.

## Setup

You need [Node.js](https://nodejs.org) 22.13 or newer.

1. Create an application at the [Discord Developer Portal](https://discord.com/developers/applications), open **Bot** and copy the token. No privileged intents are needed.
2. In **OAuth2 → URL Generator** tick `bot` and `applications.commands`, then the permissions **View Channels**, **Send Messages**, **Embed Links** and **Read Message History**. Open the generated link and add the bot to your server.
3. Download this repository and install it:

   ```sh
   npm install
   ```

4. Copy `.env.example` to `.env` and fill in `DISCORD_TOKEN` and `DUTY_CHANNEL_ID`.
5. Start the bot:

   ```sh
   npm start
   ```

The panel appears in the duty channel. Run only one copy of the bot per database file.

## Settings

| Variable | Default | Meaning |
| --- | --- | --- |
| `DISCORD_TOKEN` | required | Bot token. Keep it secret. |
| `DUTY_CHANNEL_ID` | required | Channel with the panel |
| `LOG_CHANNEL_ID` | empty | Channel for shift records |
| `PANEL_TITLE` | by language | Heading of the panel |
| `LANGUAGE` | `en` | `en` or `cs` |
| `REMINDER_MINUTES` | `120` | When to send the reminder, `0` turns it off |
| `LOCK_CHANNEL` | `false` | `true` removes @everyone's right to write in the duty channel. The bot then also needs **Manage Roles**. |
| `DATABASE_PATH` | `data/duty.sqlite` | Where shifts are stored |

To back up the history, stop the bot and copy the database file.

On a host with a temporary disk, point `DATABASE_PATH` to a persistent volume, otherwise the history is lost with every deploy.

## Stored data

The bot stores Discord user IDs and the start and end times of shifts, nothing else. Everything stays in your database file.

## Development

```sh
npm test
```

The tests need neither Discord nor a token. To add a language, copy the `en` block in `src/messages.js`.

## License

[MIT](LICENSE)
