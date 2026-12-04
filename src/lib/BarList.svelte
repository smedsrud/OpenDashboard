<script>
  import { flip } from 'svelte/animate';
  import { fade } from 'svelte/transition';
  import HBar from './HBar.svelte';
  import { uniqBy, n, fmt } from './util.js';

  let { items = [], label = (x) => x, tone = 'accent', empty = 'Ingen data' } = $props();
  const rows = $derived(uniqBy(items, (i) => i.name));
  const max = $derived(Math.max(1, ...rows.map((r) => n(r.count))));
</script>

{#if rows.length}
  <ol class="list">
    {#each rows as row (row.name)}
      <li animate:flip={{ duration: 600 }} in:fade={{ duration: 400 }}>
        <div class="line">
          <span class="name" title={label(row.name)}>{label(row.name)}</span>
          <span class="count">{fmt(row.count)}</span>
        </div>
        <HBar ratio={n(row.count) / max} {tone} />
      </li>
    {/each}
  </ol>
{:else}
  <p class="empty">{empty}</p>
{/if}

<style>
  .list { list-style: none; margin: 0; padding: 0; display: grid; gap: 11px; }
  .line { display: flex; justify-content: space-between; gap: 10px; font-size: 13px; margin-bottom: 5px; }
  .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--ink); }
  .count { color: var(--muted); font-variant-numeric: tabular-nums; }
  .empty { color: var(--muted); font-size: 13px; margin: 0; }
</style>
