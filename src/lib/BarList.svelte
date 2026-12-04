<script>
  import { flip } from 'svelte/animate';
  import { rise } from './motion.js';
  import HBar from './HBar.svelte';
  import { uniqBy, n, fmt } from './util.js';

  let { items = [], label = (x) => x, tone = 'paper', empty = 'Ingen data', delay = 0, limit = 8, highlight = null, onselect = null } = $props();
  const rows = $derived(uniqBy(items, (i) => i.name).slice(0, limit));
  const max = $derived(Math.max(1, ...rows.map((r) => n(r.count))));
</script>

{#if rows.length}
  <ol class="list">
    {#each rows as row, i (row.name)}
      <li animate:flip={{ duration: 700 }} in:rise|global={{ delay: delay + i * 70, y: 16 }} class:hl={highlight?.(row.name)}>
        <svelte:element this={onselect ? 'button' : 'div'} class="row" class:tap={!!onselect} onclick={() => onselect?.(row.name)} role={onselect ? undefined : 'presentation'}>
        <div class="line">
          <span class="rank">{i + 1}</span>
          <span class="name">{label(row.name)}</span>
          <span class="count">{fmt(row.count)}</span>
        </div>
        <HBar ratio={n(row.count) / max} tone={highlight?.(row.name) ? 'red' : tone} delay={delay + 150 + i * 70} />
        </svelte:element>
      </li>
    {/each}
  </ol>
{:else}
  <p class="empty">{empty}</p>
{/if}

<style>
  .list { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.62em; }
  .line { display: flex; align-items: baseline; gap: 0.6em; margin-bottom: 0.3em; }
  .rank { width: 1.4em; color: var(--faint); font-size: 0.9em; }
  .name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .count { color: var(--paper); font-weight: 600; font-variant-numeric: lining-nums tabular-nums; }
  .hl .name { color: var(--signal); font-weight: 600; }
  .empty { color: var(--muted); margin: 0; }
  .row { all: unset; box-sizing: border-box; display: block; width: 100%; padding: 0.15em 0; }
  .row.tap { cursor: pointer; -webkit-tap-highlight-color: transparent; }
  .row.tap:active { background: var(--rule-soft); }
  .row.tap .count::after { content: '›'; color: var(--faint); margin-left: 0.5em; }
</style>
