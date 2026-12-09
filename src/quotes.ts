const REQUEST_TIMEOUT_MS = 10_000;
const FALLBACK = {
  english: 'Every small step counts.',
  spanish: 'Cada pequeño paso cuenta.',
  author: 'Motivation Bot',
};

// Split at whitespace where possible; count UTF-8 bytes, not JS characters.
function translationChunks(text: string): string[] {
  const chunks: string[] = [];
  let chunk = '';
  for (const token of text.match(/\S+\s*/gu) ?? []) {
    if (Buffer.byteLength(chunk + token, 'utf8') <= 500) {
      chunk += token;
      continue;
    }
    if (chunk.trim()) chunks.push(chunk.trim());
    chunk = '';
    for (const character of token) {
      if (Buffer.byteLength(chunk + character, 'utf8') > 500) {
        chunks.push(chunk.trim());
        chunk = '';
      }
      chunk += character;
    }
  }
  if (chunk.trim()) chunks.push(chunk.trim());
  return chunks;
}

export async function translateToSpanish(text: string): Promise<string> {
  if (!text.trim()) throw new Error('Cannot translate an empty quote');
  const translations: string[] = [];
  for (const chunk of translationChunks(text)) {
    const params = new URLSearchParams({ q: chunk, langpair: 'en|es' });
    const response = await fetch(`https://api.mymemory.translated.net/get?${params}`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`Translation API returned HTTP ${response.status}`);
    const data = await response.json();
    const translated = data?.responseData?.translatedText;
    if (Number(data?.responseStatus) !== 200 || typeof translated !== 'string' || !translated.trim()) {
      throw new Error(`Translation API returned status ${data?.responseStatus}: ${data?.responseDetails ?? 'Missing translated text'}`);
    }
    translations.push(translated.trim());
  }
  return translations.join(' ');
}

function formatQuote(english: string, spanish: string, author: string): string {
  return `🚀 **Daily Boost**\n🇬🇧 **English:** "${english}" — *${author}*\n🇪🇸 **Español:** "${spanish}"`;
}

export async function createDailyMessage(): Promise<string> {
  try {
    const response = await fetch('https://zenquotes.io/api/random', {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`Quote API returned HTTP ${response.status}`);
    const data = await response.json();
    const quote = Array.isArray(data) ? data[0] : undefined;
    if (typeof quote?.q !== 'string' || !quote.q.trim() || typeof quote?.a !== 'string' || !quote.a.trim()) {
      throw new Error('Quote API returned an invalid quote');
    }
    const spanish = await translateToSpanish(quote.q);
    const message = formatQuote(quote.q, spanish, quote.a);
    if (message.length > 2000) throw new Error('Bilingual quote exceeds Discord message limit');
    return message;
  } catch (error) {
    console.error('Failed to prepare bilingual quote; using built-in bilingual quote:', error);
    return formatQuote(FALLBACK.english, FALLBACK.spanish, FALLBACK.author);
  }
}
