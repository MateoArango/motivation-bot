import { Client, GatewayIntentBits, TextChannel } from 'discord.js';
import cron from 'node-cron';
import dotenv from 'dotenv';
import express from 'express';

dotenv.config();

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

// Defining the shape of the API response data
interface ZenQuote {
  q: string; // The quote text
  a: string; // The author name
}

interface TranslationResponse {
  responseStatus: number;
  responseData?: {
    translatedText?: string;
  };
}

async function translateToSpanish(text: string): Promise<string> {
  const params = new URLSearchParams({ q: text, langpair: 'en|es' });
  const response = await fetch(`https://api.mymemory.translated.net/get?${params}`);

  if (!response.ok) {
    throw new Error(`Translation API returned HTTP ${response.status}`);
  }

  const data = await response.json() as TranslationResponse;
  const translatedText = data.responseData?.translatedText?.trim();
  if (data.responseStatus !== 200 || !translatedText) {
    throw new Error(`Translation API returned status ${data.responseStatus}`);
  }

  return translatedText;
}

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
      // Fetching from the public external API
      const response = await fetch('https://zenquotes.io/api/random');
      const data = await response.json() as ZenQuote[];
// QA Check: Make sure data[0] actually exists before destructuring
      const firstQuote = data[0];
      if (!firstQuote) {
        throw new Error('API returned an empty dataset');
      }
      const { q, a } = firstQuote;
      let spanishQuote: string | undefined;
      try {
        spanishQuote = await translateToSpanish(q);
      } catch (error) {
        console.error('❌ Failed to translate the quote to Spanish:', error);
      }

      const spanishLine = spanishQuote ? `\n🇪🇸 **Español:** "${spanishQuote}"` : '';
      await channel.send(`🚀 **Daily Boost:** "${q}" — *${a}*${spanishLine}`);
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
