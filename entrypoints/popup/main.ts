import { browser } from 'wxt/browser';

async function init() {
  const apiKeyInput = document.getElementById('apiKey') as HTMLInputElement;
  const langSelect = document.getElementById('targetLang') as HTMLSelectElement;
  const enabledCheckbox = document.getElementById('enabled') as HTMLInputElement;
  const saveBtn = document.getElementById('saveBtn') as HTMLButtonElement;
  const message = document.getElementById('message') as HTMLParagraphElement;

  const data = await browser.storage.sync.get(['deeplApiKey', 'targetLang', 'enabled']) as {
    deeplApiKey?: string;
    targetLang?: string;
    enabled?: boolean;
  };

  apiKeyInput.value = data.deeplApiKey ?? '';
  langSelect.value = data.targetLang ?? 'ru';
  enabledCheckbox.checked = data.enabled ?? true;   // по умолчанию включено

  saveBtn.addEventListener('click', async () => {
    const key = apiKeyInput.value.trim();

    if (!key) {
      message.textContent = '❌ Please enter your DeepL API key';
      message.style.color = 'red';
      return;
    }

    await browser.storage.sync.set({
      deeplApiKey: key,
      targetLang: langSelect.value,
      enabled: enabledCheckbox.checked
    });

    message.textContent = '✅ Settings saved!';
    message.style.color = 'green';
  });
}

init();