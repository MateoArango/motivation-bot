### Project Documentation Update

This update clarifies the existing features and introduces a new environment variable for improved deployment flexibility.

#### New Features & Components

*   **Discord Motivation Bot**: The core service provides automated motivational content to Discord servers using modern asynchronous patterns.
    *   **Automated Scheduling**: Powered by `node-cron`, the bot posts once a day at `7:00 AM` Colombia time (`America/Bogota`), whatever the server's timezone. Change it with `DAILY_TIME` and `TIMEZONE`.
    *   **365 Bilingual Quotes**: Quotes live in `quotes.json` (English, Spanish, author and a theme emoji). They are shuffled and none repeats until all 365 have been used. No external API is needed.
    *   **Message Format**: `🐸 **Daily Boost:** "quote" 🌱 — *Author*` with the Spanish translation on the next line.
    *   **Discord Rate-Limit Handling**: Before logging in, the bot checks whether Discord is blocking the host's IP (HTTP 429) and waits out the `retry-after` time instead of retrying, so the block isn't extended.
*   **Keep-Alive Web Server**: A built-in Express server provides a health check endpoint to ensure the bot remains active on hosting platforms with auto-sleep features.
    *   **Health Check Endpoint**: `GET /` provides a simple status message confirming the bot's operational state.
    *   **Cloud Compatibility**: Optimized for deployment on platforms like Render and Heroku.
*   **Security & Environment Enhancements**:
    *   **Environment Isolation**: The `.gitignore` has been updated to strictly exclude `.env` files, ensuring sensitive API tokens and local configurations remain secure.
    *   **Modern TypeScript Stack**: The project utilizes `nodenext` module resolution and `esnext` targets for modern Node.js compatibility and optimized process management.

#### New Parameters & Environment Variables

The application relies on the following environment variables for configuration. A new `PORT` variable has been introduced to allow customization of the keep-alive server's port.

| Variable        | Description                                                  | Required | Default |
| :-------------- | :----------------------------------------------------------- | :------- | :------ |
| `DISCORD_TOKEN` | The authentication token for the Discord Bot.                | Yes      | -       |
| `CHANNEL_ID`    | The specific Discord Text Channel ID where quotes will be sent. | Yes      | -       |
| `PORT`          | The port used by the Express keep-alive server.              | No       | `3000`  |
| `DAILY_TIME`    | Daily post time, 24h `HH:MM`. Empty turns the daily post off. | No       | `07:00` |
| `TIMEZONE`      | Timezone for `DAILY_TIME`.                                   | No       | `America/Bogota` |
| `EVERY_MINUTES` | Extra repeating posts for testing, e.g. `5`.                 | No       | `0` (off) |