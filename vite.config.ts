import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'BroilerOS',
        short_name: 'BroilerOS',
        description: 'Farm records and practical tools for broiler farmers.',
        theme_color: '#173f35',
        background_color: '#f6f8f5',
        display: 'standalone',
        start_url: '/',
        scope: '/',
      },
    }),
  ],
});
