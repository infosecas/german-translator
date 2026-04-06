import { defineContentScript, createShadowRootUi, storage } from '#imports';
import React from 'react';
import ReactDOM from 'react-dom/client';

export default defineContentScript({
  matches: ['<all_urls>'],
  cssInjectionMode: 'ui',

  async main(ctx) {
    const ui = await createShadowRootUi(ctx, {
      name: 'word-translator-tooltip',
      position: 'overlay',
      anchor: 'body',

      onMount: (container) => {
        const wrapper = document.createElement('div');
        container.appendChild(wrapper);
        const root = ReactDOM.createRoot(wrapper);
        root.render(<Tooltip />);
        return root;
      },
      onRemove: (root) => root?.unmount(),
    });

    ui.mount();

    let lastSelection = '';

    document.addEventListener('mouseup', async () => {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed) return;

      const text = selection.toString().trim();
      if (text.length < 2 || text.length > 40 || text === lastSelection) return;

      lastSelection = text;

      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();

      // Determine translation direction
      const isCyrillic = /[\u0400-\u04FF]/.test(text);
      const hasGermanChars = /[äöüßÄÖÜ]/.test(text);

      let fromLang = 'auto';
      let toLang = 'ru';

      if (isCyrillic) {
        fromLang = 'ru';
        toLang = 'de';
      } else {
        fromLang = hasGermanChars ? 'de' : 'auto';
        toLang = await getTargetLang();
      }

      const translation = await translateWord(text, fromLang, toLang);

      window.dispatchEvent(
        new CustomEvent('show-translation', {
          detail: {
            original: text,
            translation,
            position: {
              top: rect.top + window.scrollY - 12,
              left: rect.left + window.scrollX + rect.width / 2,
            },
          },
        })
      );
    });

    document.addEventListener('mousedown', () => {
      window.dispatchEvent(new CustomEvent('hide-translation'));
    });
  },
});

// Tooltip Component
function Tooltip() {
  const [visible, setVisible] = React.useState(false);
  const [data, setData] = React.useState({ original: '', translation: '', position: { top: 0, left: 0 } });

  React.useEffect(() => {
    const show = (e: any) => { setData(e.detail); setVisible(true); };
    const hide = () => setVisible(false);

    window.addEventListener('show-translation', show);
    window.addEventListener('hide-translation', hide);

    return () => {
      window.removeEventListener('show-translation', show);
      window.removeEventListener('hide-translation', hide);
    };
  }, []);

  if (!visible) return null;

  return React.createElement('div', {
    style: {
      position: 'absolute',
      top: `${data.position.top}px`,
      left: `${data.position.left}px`,
      transform: 'translate(-50%, -100%)',
      backgroundColor: '#1f2937',
      color: '#fff',
      padding: '10px 16px',
      borderRadius: '10px',
      boxShadow: '0 10px 15px -3px rgba(0,0,0,0.4)',
      zIndex: 2147483647,
      whiteSpace: 'nowrap',
      fontSize: '16px',
      pointerEvents: 'none',
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
    }
  },
    React.createElement('span', { style: { fontSize: '13px', opacity: 0.7 } }, data.original),
    React.createElement('span', { style: { fontSize: '18px' } }, '→'),
    React.createElement('span', { style: { fontWeight: 600 } }, data.translation),
    React.createElement('div', {
      style: {
        position: 'absolute',
        bottom: '-6px',
        left: '50%',
        width: '12px',
        height: '12px',
        backgroundColor: '#1f2937',
        transform: 'translateX(-50%) rotate(45deg)',
      }
    })
  );
}

// Helper functions
async function getTargetLang(): Promise<string> {
  const items = await storage.getItems(['sync:targetLang']);
  return (items[0]?.value as string) || 'ru';
}

async function translateWord(text: string, from: string, to: string): Promise<string> {
  const items = await storage.getItems(['sync:deeplApiKey']);
  const apiKey = items[0]?.value as string | undefined;

  if (!apiKey) return 'Please set your DeepL API key in extension settings';

  try {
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

    if (!res.ok) return `DeepL error (${res.status})`;

    const data = await res.json();
    return data.translations[0].text;
  } catch (err) {
    console.error('Translation error:', err);
    return 'Translation error. Check your API key.';
  }
}