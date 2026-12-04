<script>
  // Items: { key, title, meta?, aside?, badge? }. No links: this is a non-interactive wall display.
  import { flip } from 'svelte/animate';
  import { rise } from './motion.js';
  import { getContext } from 'svelte';
  import { uniqBy, goneText } from './util.js';
  const open = getContext('openDetail');

  let { items = [], fresh = new Set(), empty = 'Ingen oppføringer', delay = 0, limit = 8 } = $props();
  const list = $derived(uniqBy(items, (i) => i.key).slice(0, limit));
  function openAt(i) {
    const withDetail = list.filter((x) => x.detail);
    const pos = withDetail.indexOf(list[i]);
    open?.(list[i].detail(), withDetail.map((x) => x.detail), pos);
  }
</script>

{#if list.length}
  <div class="list">
    {#each list as it, i (it.key)}
      <!-- svelte-ignore a11y_no_noninteractive_tabindex (role is button whenever tabindex is set) -->
      <div class="item" class:gone={!!it.gone} class:fresh={fresh.has(it.key)} class:tap={!!it.detail} animate:flip={{ duration: 600 }} in:rise|global={{ delay: delay + Math.min(i, 8) * 80, y: 18 }}
        role={it.detail ? 'button' : undefined} tabindex={it.detail ? 0 : undefined}
        onclick={() => it.detail && openAt(i)}
        onkeydown={(e) => it.detail && (e.key === 'Enter' || e.key === ' ') && openAt(i)}>
        {#if it.badge}<span class="badge">{it.badge}</span>{/if}
        <div class="main">
          <div class="title">{it.title}{#if it.gone}<span class="gone-tag">{goneText(it.gone)}</span>{/if}</div>
          {#if it.meta}<div class="meta">{it.meta}</div>{/if}
        </div>
        {#if it.aside}<span class="aside">{it.aside}</span>{/if}
        {#if it.detail}<span class="more" aria-hidden="true">›</span>{/if}
      </div>
    {/each}
  </div>
{:else}
  <p class="empty">{empty}</p>
{/if}

<style>
  .list { list-style: none; margin: 0; padding: 0; }
  .item { display: flex; gap: 0.9em; align-items: baseline; padding: 0.62em 0; border-bottom: 1px solid var(--rule-soft); }
  .item:first-child { padding-top: 0; }
  .item:last-child { border-bottom: 0; }
  .main { flex: 1; min-width: 0; }
  .title { font-size: 1em; font-weight: 500; line-height: 1.3; }
  .meta { font-size: 0.78em; color: var(--muted); margin-top: 0.2em; }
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
  .gone, .gone :global(*) { color: #d98c97 !important; font-style: italic; }
  .gone-tag { font-size: 0.72em; font-style: italic; color: #d98c97; margin-left: 0.6em; white-space: nowrap; }
  .more { color: var(--faint); font-size: 1.2em; line-height: 1; }
  .tap { cursor: pointer; -webkit-tap-highlight-color: transparent; transition: background 0.15s; }
  .tap:active { background: var(--rule-soft); }
  .item.fresh { animation: fresh 6s ease-out; }
  @keyframes fresh { from { background: var(--signal-soft); } to { background: transparent; } }
</style>
