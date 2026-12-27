# Discord Duty Bot

Malý bot na měření služby pro roleplay komunity (policie, záchranka, mechanici a podobně). Členové se přihlašují do služby a odhlašují z ní dvěma tlačítky a bot počítá čas. Běží na tvém počítači nebo hostingu.

[English](README.md)

## Co umí

- **Panel s tlačítky** v jednom kanálu, který ukazuje, kolik lidí je zrovna ve službě
- **Historie služeb** v jednom souboru SQLite, takže není potřeba databázový server
- **Připomínka do soukromé zprávy**, když služba trvá moc dlouho, s tlačítkem na ukončení
- **Žebříček** za 7 dní, 30 dní nebo celkem
- **Kanál se záznamy** o začátku a konci každé služby (nepovinný)
- **Čeština a angličtina**

## Příkazy

| Příkaz | Kdo | Co dělá |
| --- | --- | --- |
| `/dutytime [user]` | všichni | Odsloužený čas a počet služeb |
| `/dutyboard [period]` | všichni | Žebříček dokončených služeb |
| `/dutyend user` | Spravovat server | Ukončí službu někomu jinému |

## Instalace

Potřebuješ [Node.js](https://nodejs.org) 22.13 nebo novější.

1. Na [Discord Developer Portal](https://discord.com/developers/applications) vytvoř aplikaci, otevři **Bot** a zkopíruj token. Žádné zvláštní intenty nejsou potřeba.
2. V **OAuth2 → URL Generator** zaškrtni `bot` a `applications.commands` a pak oprávnění **View Channels**, **Send Messages**, **Embed Links** a **Read Message History**. Otevři vygenerovaný odkaz a přidej bota na server.
3. Stáhni si tenhle repozitář a spusť `npm install`.
4. Zkopíruj `.env.example` jako `.env`, vyplň `DISCORD_TOKEN` a `DUTY_CHANNEL_ID` a pro češtinu nastav `LANGUAGE=cs`.
5. Spusť bota příkazem `npm start`.

Všechna nastavení jsou popsaná v souboru `.env.example` a v [anglickém návodu](README.md#settings).

## Uložená data

Bot ukládá jen Discord ID a časy začátku a konce služby. Všechno zůstává ve tvém databázovém souboru.

Historii zazálohuješ tak, že bota vypneš a databázový soubor zkopíruješ.

## Licence

[MIT](LICENSE)
