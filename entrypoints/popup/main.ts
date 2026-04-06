import { browser } from 'wxt/browser';

async function init() {
  const apiKeyInput = document.getElementById('apiKey') as HTMLInputElement;
  const langSelect = document.getElementById('targetLang') as HTMLSelectElement;
  const saveBtn = document.getElementById('saveBtn') as HTMLButtonElement;
  const message = document.getElementById('message') as HTMLParagraphElement;

  const data = await browser.storage.sync.get(['deeplApiKey', 'targetLang']) as {
    deeplApiKey?: string;
    targetLang?: string;
  };

  apiKeyInput.value = data.deeplApiKey ?? '';
  langSelect.value = data.targetLang ?? 'ru';

  saveBtn.addEventListener('click', async () => {
    const key = apiKeyInput.value.trim();

    if (!key) {
      message.textContent = '❌ Please enter your DeepL API key';
      message.style.color = 'red';
      return;
    }

    await browser.storage.sync.set({
      deeplApiKey: key,
      targetLang: langSelect.value
    });

    message.textContent = '✅ Settings saved! Reload the page to apply changes.';
    message.style.color = 'green';
  });
}

init();