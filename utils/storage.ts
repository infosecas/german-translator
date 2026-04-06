import { storage } from '#imports';

export async function getApiKey(): Promise<string | undefined> {
  const items = await storage.getItems(['sync:deeplApiKey']);
  return items[0]?.value as string | undefined;
}

export async function getTargetLang(): Promise<string> {
  const items = await storage.getItems(['sync:targetLang']);
  return (items[0]?.value as string) || 'ru';
}