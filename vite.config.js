import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  base: './',
  plugins: [svelte()],
  build: {
    assetsInlineLimit: 0, // no data: URIs, so the CSP can stay at 'self'
    modulePreload: { polyfill: false },
    sourcemap: false,
    target: 'es2022',
  },
});
