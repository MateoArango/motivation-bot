import { Client, GatewayIntentBits, TextChannel } from 'discord.js';
import cron from 'node-cron';
import dotenv from 'dotenv';
import express from 'express';
import { createDailyMessage } from './quotes.js';

dotenv.config();

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

client.once('clientReady', (c) => {
  console.log(`✅ Success! ${c.user.tag} is now monitoring the motivation levels.`);

  // Scheduled to run at 7 am in Colombia time
  cron.schedule('0 12 * * *', async () => { // This is because the server has 5 hours more = 12 = 7am
    const channel = client.channels.cache.get(process.env.CHANNEL_ID!) as TextChannel;
    
    if (!channel) {
      console.error("❌ Could not find the channel. Check your CHANNEL_ID.");
      return;
    }

    console.log('⏳ Fetching fresh motivation from ZenQuotes...');

    try {
      await channel.send({ content: await createDailyMessage(), allowedMentions: { parse: [] } });
      console.log('🚀 API Motivation delivered.');
    } catch (error) {
      // QA Mindset: Graceful error handling so your bot doesn't crash on network failures
      console.error("❌ Failed to fetch or send the dynamic quote:", error);
    }
  }
);
});

client.login(process.env.DISCORD_TOKEN);



// Keep-alive server to prevent unservice on platforms like Render

const app = express();
const PORT = process.env.PORT || 3000;

// Expose a health check endpoint
app.get('/', (req, res) => {
  res.send('🤖 Bot is awake and running smoothly!');
});

// Start the web server RENDER
app.listen(PORT, () => {
  console.log(`🌐 Keep-alive server listening on port ${PORT}`);
});

// Developed by MAV (author) 2024-05-27
