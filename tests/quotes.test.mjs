import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createDailyMessage, translateToSpanish } from '../dist/quotes.js';

const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; });
const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
const success = (text = 'Cree en ti.') => json({ responseStatus: 200, responseData: { translatedText: text } });

test('should include English, Spanish and author when APIs succeed', async () => {
  globalThis.fetch = async (url, options) => {
    assert.ok(options.signal instanceof AbortSignal);
    if (String(url).includes('zenquotes')) return json([{ q: 'Believe in yourself.', a: 'Author' }]);
    assert.equal(new URL(url).searchParams.get('langpair'), 'en|es');
    return success();
  };
  const message = await createDailyMessage();
  assert.equal(message, '🐸 **Daily Boost**\n"Believe in yourself."\n*"Cree en ti."*\n— Author');
});

test('should split long Unicode quotes into requests within 500 bytes', async () => {
  const chunks = [];
  globalThis.fetch = async (url) => {
    const chunk = new URL(url).searchParams.get('q');
    assert.ok(Buffer.byteLength(chunk, 'utf8') <= 500);
    chunks.push(chunk);
    return success(chunk);
  };
  const text = '🌟'.repeat(260);
  const translated = await translateToSpanish(text);
  assert.equal(chunks.join(''), text);
  assert.equal(translated.replaceAll(' ', ''), text);
  assert.equal(chunks.length, 3);
});

test('should preserve words when splitting long sentences', async () => {
  globalThis.fetch = async (url) => success(new URL(url).searchParams.get('q'));
  const text = 'Keep moving forward. '.repeat(40).trim();
  assert.equal(await translateToSpanish(text), text);
});

test('should accept a numeric string success status', async () => {
  globalThis.fetch = async () => json({ responseStatus: '200', responseData: { translatedText: 'Hola' } });
  assert.equal(await translateToSpanish('Hello'), 'Hola');
});

test('should report API failure details when translation is rejected', async () => {
  globalThis.fetch = async () => json({ responseStatus: '403', responseDetails: 'Quota exceeded' });
  await assert.rejects(translateToSpanish('Hello'), /403: Quota exceeded/);
});

for (const failure of ['timeout', 'http', 'empty', 'malformed', 'too long']) {
  test(`should return a complete bilingual fallback when ${failure} occurs`, async (t) => {
    t.mock.method(console, 'error', () => {});
    globalThis.fetch = async (url, options) => {
      assert.ok(options.signal instanceof AbortSignal);
      if (failure === 'timeout') throw new DOMException('Timed out', 'TimeoutError');
      if (failure === 'http') return json({}, 503);
      if (failure === 'empty') return json([]);
      if (failure === 'malformed') return json([{ q: null, a: 'Author' }]);
      if (String(url).includes('zenquotes')) return json([{ q: failure === 'too long' ? 'a'.repeat(2100) : 'Hello', a: 'Author' }]);
      return success('b'.repeat(500));
    };
    const message = await createDailyMessage();
    assert.equal(message, '🐸 **Daily Boost**\n"Every small step counts."\n*"Cada pequeño paso cuenta."*\n— Motivation Bot');
    assert.ok(message.length <= 2000);
  });
}

for (const failure of ['429', 'timeout', 'empty translation', 'invalid json', 'oversized translation']) {
  test(`should preserve English and author when translation returns ${failure}`, async (t) => {
    t.mock.method(console, 'error', () => {});
    globalThis.fetch = async (url) => {
      if (String(url).includes('zenquotes')) return json([{ q: 'Believe in yourself.', a: 'Original Author' }]);
      if (failure === '429') return json({}, 429);
      if (failure === 'timeout') throw new DOMException('Timed out', 'TimeoutError');
      if (failure === 'invalid json') return new Response('not json');
      return success(failure === 'oversized translation' ? 'a'.repeat(2000) : '');
    };
    assert.equal(await createDailyMessage(), '🐸 **Daily Boost**\n"Believe in yourself."\n— Original Author');
  });
}

test('should reject empty input before calling the translation API', async () => {
  globalThis.fetch = async () => { throw new Error('Unexpected API call'); };
  await assert.rejects(translateToSpanish('  '), /empty quote/);
});
