import { defineConfig } from 'wxt';

export default defineConfig({
  manifest: {
    permissions: ['storage'],
    host_permissions: [
      "https://api-free.deepl.com/*"
    ],
    action: {
      default_popup: 'index.html',
    },
  },
});