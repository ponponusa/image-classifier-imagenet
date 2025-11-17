import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import node from '@astrojs/node';

// https://astro.build/config
export default defineConfig({
  integrations: [svelte()],
  output: 'hybrid',
  adapter: node({
    mode: 'standalone',
  }),
  server: {
    host: '0.0.0.0',
    port: process.env.PORT ? parseInt(process.env.PORT) : 4321,
  },
  // Render.comドメインでの利用を許可
  site: process.env.RENDER ? 'https://image-classifier-imagenet.onrender.com' : 'http://localhost:4321',
  vite: {
    optimizeDeps: {
      exclude: ['onnxruntime-web'],
    },
    assetsInclude: ['**/*.wasm', '**/*.mjs'],
  },
});
