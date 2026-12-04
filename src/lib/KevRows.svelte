<script>
  import { flip } from 'svelte/animate';
  import { rise } from './motion.js';
  import Epss from './Epss.svelte';
  import { getContext } from 'svelte';
  import { uniqBy, shortDate, daysUntil, goneText } from './util.js';
  import { kevDetail } from './details.js';
  const open = getContext('openDetail');

  let { rows = [], fresh = new Set(), limit = 7, delay = 0 } = $props();
  const list = $derived(uniqBy(rows, (r) => r.cve).slice(0, limit));

  function due(d) {
    const left = daysUntil(d);
    if (left === null) return { text: '–', cls: '' };
    if (left < 0) return { text: `Frist ${shortDate(d)}`, cls: 'past' };
    if (left === 0) return { text: 'Frist i dag', cls: 'soon' };
    return { text: `Frist om ${left} d`, cls: left <= 7 ? 'soon' : '' };
  }
</script>

<div class="list">
  {#each list as r, i (r.cve)}
    {@const d = due(r.dueDate)}
    <div class="item tap" class:gone={r.removed} class:fresh={fresh.has(r.cve)} animate:flip={{ duration: 600 }} in:rise|global={{ delay: delay + Math.min(i, 8) * 90, y: 22 }}
      role="button" tabindex="0" onclick={() => open?.(kevDetail(r), list.map((x) => () => kevDetail(x)), i)} onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && open?.(kevDetail(r), list.map((x) => () => kevDetail(x)), i)}>
      <div class="date">
        <span class="day">{shortDate(r.dateAdded)}</span>
        <span class="due {d.cls}">{d.text}</span>
      </div>
      <div class="what">
        <div class="product">
          {#if r.product.toLowerCase().startsWith(r.vendor.toLowerCase())}<b>{r.product}</b>{:else}<b>{r.vendor}</b> {r.product}{/if}
        </div>
        <div class="name">
          <span class="cve">{r.cve}</span>{#if r.removed}<span class="gone-tag">{goneText(r.removedAt)}</span>{/if}
          {#if r.ransomware}<span class="tag">Ransomware</span>{/if}
          <span class="desc">{r.name}</span>
        </div>
      </div>
      <div class="epss">
        <span class="k">EPSS</span>
        <Epss value={r.epss} delay={delay + 300 + Math.min(i, 8) * 90} />
      </div>
    </div>
  {/each}
</div>

<style>
  .list { list-style: none; margin: 0; padding: 0; }
  .item {
    display: grid;
    grid-template-columns: 9.2em 1fr 8.5em;
    gap: 1.4em;
    align-items: center;
    padding: 0.78em 0;
    border-bottom: 1px solid var(--rule-soft);
  }
  .item:first-child { padding-top: 0.2em; }
  .item:last-child { border-bottom: 0; }
  .date { display: grid; gap: 0.15em; }
  .day { font-size: 1.2em; font-weight: 600; line-height: 1; }
  .due { font-size: 0.78em; color: var(--muted); }
  .due.soon { color: var(--ochre); font-weight: 600; }
  .what { min-width: 0; }
  .product { font-size: 1.2em; letter-spacing: -0.01em; color: var(--paper-2); }
  .product b { color: var(--paper); font-weight: 560; }
  .name { margin-top: 0.2em; font-size: 0.82em; color: var(--muted); line-height: 1.4; }
  .cve { color: var(--paper-2); font-weight: 600; margin-right: 0.6em; font-variant-numeric: tabular-nums; }
  .tag { font-size: 0.8em; font-weight: 700; font-stretch: 82%; letter-spacing: 0.08em; text-transform: uppercase; color: var(--signal); margin-right: 0.8em; }
  .epss { display: grid; gap: 0.2em; }
  .k { font-size: 0.66em; letter-spacing: 0.08em; color: var(--faint); font-weight: 650; }
  .item.fresh { animation: fresh 6s ease-out; }
  .gone, .gone :global(*) { color: #d98c97 !important; font-style: italic; }
  .gone-tag { font-size: 0.72em; font-style: italic; color: #d98c97; margin-left: 0.6em; white-space: nowrap; }
  .tap { cursor: pointer; -webkit-tap-highlight-color: transparent; transition: background 0.15s; }
  .tap:active { background: var(--rule-soft); }
  @keyframes fresh { from { background: var(--signal-soft); } to { background: transparent; } }
</style>
