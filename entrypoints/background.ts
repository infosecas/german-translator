// entrypoints/background.ts
import { storage } from '#imports';

export default defineBackground(() => {
  console.log('✅ Background script started');

  browser.runtime.onMessage.addListener((message: any, sender: any, sendResponse: any) => {
    if (message.type === 'translate') {
      translateWithDeepL(message.text, message.from, message.to)
        .then((result) => sendResponse({ result }))
        .catch((err) => {
          console.error('Background error:', err);
          sendResponse({ error: err.message || 'Translation error' });
        });
      return true; // важно для async ответа
    }
  });
});

async function translateWithDeepL(text: string, from: string, to: string) {
  const items = await storage.getItems(['sync:deeplApiKey']);
  const apiKey = items[0]?.value as string | undefined;

  if (!apiKey) {
    throw new Error('API key not found in settings');
  }

  const res = await fetch('https://api-free.deepl.com/v2/translate', {
    method: 'POST',
    headers: {
      'Authorization': `DeepL-Auth-Key ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      text: [text],
      source_lang: from === 'auto' ? undefined : from.toUpperCase(),
      target_lang: to.toUpperCase(),
    }),
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`DeepL error ${res.status}: ${errorText}`);
  }

  const data = await res.json();
  return data.translations[0].text;
}