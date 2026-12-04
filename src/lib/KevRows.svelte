<script>
  import { flip } from 'svelte/animate';
  import { rise } from './motion.js';
  import Epss from './Epss.svelte';
  import { uniqBy, shortDate, daysUntil } from './util.js';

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

<ol>
  {#each list as r, i (r.cve)}
    {@const d = due(r.dueDate)}
    <li class:fresh={fresh.has(r.cve)} animate:flip={{ duration: 600 }} in:rise|global={{ delay: delay + i * 90, y: 22 }}>
      <div class="date">
        <span class="day">{shortDate(r.dateAdded)}</span>
        <span class="due {d.cls}">{d.text}</span>
      </div>
      <div class="what">
        <div class="product"><b>{r.vendor}</b> {r.product}</div>
        <div class="name">
          <span class="cve">{r.cve}</span>
          {#if r.ransomware}<span class="tag">Ransomware</span>{/if}
          <span class="desc">{r.name}</span>
        </div>
      </div>
      <div class="epss">
        <span class="k">EPSS</span>
        <Epss value={r.epss} delay={delay + 300 + i * 90} />
      </div>
    </li>
  {/each}
</ol>

<style>
  ol { list-style: none; margin: 0; padding: 0; }
  li {
    display: grid;
    grid-template-columns: 9.2em 1fr 8.5em;
    gap: 1.4em;
    align-items: center;
    padding: 0.78em 0;
    border-bottom: 1px solid var(--rule-soft);
  }
  li:first-child { padding-top: 0.2em; }
  li:last-child { border-bottom: 0; }
  .date { display: grid; gap: 0.15em; }
  .day { font-family: var(--serif); font-size: 1.35em; line-height: 1; }
  .due { font-size: 0.78em; color: var(--muted); }
  .due.soon { color: var(--ochre); font-weight: 600; }
  .what { min-width: 0; }
  .product { font-family: var(--serif); font-size: 1.3em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--paper-2); }
  .product b { color: var(--paper); font-weight: 560; }
  .name { margin-top: 0.2em; font-size: 0.82em; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .cve { color: var(--paper-2); font-weight: 600; margin-right: 0.6em; font-variant-numeric: tabular-nums; }
  .tag { font-size: 0.8em; font-weight: 700; font-stretch: 82%; letter-spacing: 0.08em; text-transform: uppercase; color: var(--signal); margin-right: 0.8em; }
  .epss { display: grid; gap: 0.2em; }
  .k { font-size: 0.66em; letter-spacing: 0.08em; color: var(--faint); font-weight: 650; }
  li.fresh { animation: fresh 6s ease-out; }
  @keyframes fresh { from { background: var(--signal-soft); } to { background: transparent; } }
</style>
