<script>
  // Items: { key, title, meta?, aside?, badge? }. No links: this is a non-interactive wall display.
  import { flip } from 'svelte/animate';
  import { rise } from './motion.js';
  import { uniqBy } from './util.js';

  let { items = [], fresh = new Set(), empty = 'Ingen oppføringer', delay = 0, limit = 8 } = $props();
  const list = $derived(uniqBy(items, (i) => i.key).slice(0, limit));
</script>

{#if list.length}
  <ul>
    {#each list as it, i (it.key)}
      <li class:fresh={fresh.has(it.key)} animate:flip={{ duration: 600 }} in:rise|global={{ delay: delay + i * 80, y: 18 }}>
        {#if it.badge}<span class="badge">{it.badge}</span>{/if}
        <div class="main">
          <div class="title">{it.title}</div>
          {#if it.meta}<div class="meta">{it.meta}</div>{/if}
        </div>
        {#if it.aside}<span class="aside">{it.aside}</span>{/if}
      </li>
    {/each}
  </ul>
{:else}
  <p class="empty">{empty}</p>
{/if}

<style>
  ul { list-style: none; margin: 0; padding: 0; }
  li { display: flex; gap: 0.9em; align-items: baseline; padding: 0.62em 0; border-bottom: 1px solid var(--rule-soft); }
  li:first-child { padding-top: 0; }
  li:last-child { border-bottom: 0; }
  .main { flex: 1; min-width: 0; }
  .title { font-family: var(--serif); font-size: 1.08em; line-height: 1.3; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .meta { font-size: 0.78em; color: var(--muted); margin-top: 0.2em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .aside { color: var(--muted); font-size: 0.8em; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .badge {
    flex: none;
    font-size: 0.62em;
    font-weight: 700;
    font-stretch: 82%;
    letter-spacing: 0.09em;
    text-transform: uppercase;
    color: var(--signal);
    min-width: 7em;
  }
  .empty { color: var(--muted); margin: 0; }
  li.fresh { animation: fresh 6s ease-out; }
  @keyframes fresh { from { background: var(--signal-soft); } to { background: transparent; } }
</style>
