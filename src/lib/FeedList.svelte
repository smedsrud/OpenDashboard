<script>
  // Generic compact list with keyed transitions. Items: { key, title, href?, meta, aside?, badge? }
  import { flip } from 'svelte/animate';
  import { fly } from 'svelte/transition';
  import { uniqBy, safeUrl } from './util.js';

  let { items = [], fresh = new Set(), empty = 'Ingen oppføringer' } = $props();
  const list = $derived(uniqBy(items, (i) => i.key));
</script>

{#if list.length}
  <ul>
    {#each list as it (it.key)}
      {@const href = safeUrl(it.href)}
      <li class:fresh={fresh.has(it.key)} animate:flip={{ duration: 500 }} in:fly={{ y: -8, duration: 450 }}>
        <div class="top">
          {#if it.badge}<span class="badge">{it.badge}</span>{/if}
          {#if href}
            <a class="title" {href} target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">{it.title}</a>
          {:else}
            <span class="title">{it.title}</span>
          {/if}
          {#if it.aside}<span class="aside">{it.aside}</span>{/if}
        </div>
        {#if it.meta}<div class="meta">{it.meta}</div>{/if}
      </li>
    {/each}
  </ul>
{:else}
  <p class="empty">{empty}</p>
{/if}

<style>
  ul { list-style: none; margin: 0; padding: 0; }
  li { padding: 9px 0; border-bottom: 1px solid var(--line-soft); }
  li:first-child { padding-top: 0; }
  li:last-child { border-bottom: 0; }
  .top { display: flex; gap: 8px; align-items: baseline; font-size: 13px; }
  .title { flex: 1; min-width: 0; color: var(--ink); line-height: 1.4; }
  a.title { text-decoration: none; }
  a.title:hover { text-decoration: underline; text-underline-offset: 2px; }
  .aside { color: var(--muted); font-size: 12px; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .badge {
    flex: none;
    font-size: 10.5px;
    font-weight: 600;
    color: var(--accent);
    background: var(--accent-soft);
    padding: 1px 6px;
    border-radius: 3px;
    min-width: 52px;
    text-align: center;
  }
  .meta { font-size: 12px; color: var(--muted); margin-top: 3px; line-height: 1.45; }
  .empty { color: var(--muted); font-size: 13px; margin: 0; }
  li.fresh { animation: fresh 6s ease-out; }
  @keyframes fresh { from { background: var(--accent-soft); } to { background: transparent; } }
</style>
