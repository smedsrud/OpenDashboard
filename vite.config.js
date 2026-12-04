import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

// "updated" = time of the last commit, i.e. the last published change to the app itself.
// The 5-minute data runs rebuild the site but do not change this.
let updated = new Date().toISOString();
try {
  updated = execFileSync('git', ['log', '-1', '--format=%cI'], { encoding: 'utf8' }).trim() || updated;
} catch { /* not a git checkout */ }

export default defineConfig({
  base: './',
  plugins: [svelte()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __APP_UPDATED__: JSON.stringify(updated),
  },
  build: {
    assetsInlineLimit: 0, // no data: URIs, so the CSP can stay at 'self'
    modulePreload: { polyfill: false },
    sourcemap: false,
    target: 'es2022',
  },
});
