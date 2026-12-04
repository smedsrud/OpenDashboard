<script>
  import { rise } from '../lib/motion.js';
  import SlideHead from '../lib/SlideHead.svelte';
  import Card from '../lib/Card.svelte';
  import Columns from '../lib/Columns.svelte';
  import SeverityBar from '../lib/SeverityBar.svelte';
  import Epss from '../lib/Epss.svelte';
  import ListPane from '../lib/ListPane.svelte';
  import { getContext } from 'svelte';
  import { arr, uniqBy, fmt, ago, filterList, goneText } from '../lib/util.js';
  import { nvdDetail } from '../lib/details.js';
  const open = getContext('openDetail');
  const pause = getContext('pause');

  let { data, fresh, now, st, intent = null } = $props();
  const nvd = $derived(data?.nvd);
  // Severity filter: none selected = all, with critical drawn in red on top.
  const FIELD = { CRITICAL: 'critical', HIGH: 'high', MEDIUM: 'medium', LOW: 'low', UNSCORED: 'unscored' };
  const TONE = { CRITICAL: 'sev-c', HIGH: 'sev-h', MEDIUM: 'sev-m', LOW: 'sev-l', UNSCORED: 'sev-u' };
  const LABEL = { CRITICAL: 'kritisk', HIGH: 'høy', MEDIUM: 'middels', LOW: 'lav', UNSCORED: 'ikke vurdert' };
  // svelte-ignore state_referenced_locally
  let selected = $state(intent?.severity ? [intent.severity] : []);
  function toggle(k) {
    pause?.();
    if (k === null) selected = [];
    else selected = selected.includes(k) ? selected.filter((x) => x !== k) : [...selected, k];
    if (selected.length === Object.keys(FIELD).length) selected = [];
  }
  // Stacked by severity, critical at the bottom. Hidden severities animate to zero.
  const on = (k) => !selected.length || selected.includes(k);
  // Range: last 7 days (per day) or last 12 months (per month, cached counts by CVSS v3).
  let range = $state('7d');
  function setRange(r) { pause?.(); range = r; }
  const year = $derived(data?.nvdYear);
  const monthLabel = (k) => {
    const [y, m] = String(k).split('-').map(Number);
    const name = new Intl.DateTimeFormat('nb-NO', { month: 'short' }).format(new Date(Date.UTC(y, m - 1, 15))).replace('.', '');
    return m === 1 ? `${name} ${String(y).slice(2)}` : name;
  };
  const yearCounts = $derived(arr(year?.months).reduce((acc, m) => {
    for (const [k, f] of Object.entries(FIELD)) acc[k] = (acc[k] || 0) + (Number(m[f]) || 0);
    return acc;
  }, {}));
  const source = $derived(range === '1y' ? arr(year?.months).map((m) => ({ ...m, date: m.month, count: m.total })) : arr(nvd?.daily));
  const daily = $derived(source.map((d) => {
    const segments = Object.keys(FIELD).map((k) => ({ tone: TONE[k], value: on(k) ? Number(d[FIELD[k]]) || 0 : 0 }));
    const sum = segments.reduce((s, x) => s + x.value, 0);
    // Older data without per-severity counts: fall back to the plain total.
    return sum || selected.length ? { date: d.date, count: sum, segments } : { date: d.date, count: d.count, overlay: d.critical };
  }));
  const showing = $derived(selected.length ? `Viser ${selected.map((k) => LABEL[k]).join(' + ')}` : range === '1y' ? `Siste 12 hele måneder${year?.complete ? '' : ' · bygges opp'} · CVSS v3` : 'Siste 7 dager');
  let q = $state('');
  const crit = $derived(filterList(uniqBy(nvd?.critical, (c) => c.cve), q, (c) => [c.cve, c.description, c.summary, ...(c.cwes || [])]));
  const title = $derived(nvd ? `${fmt(nvd.bySeverity?.CRITICAL)} kritiske av ${fmt(nvd.total)} nye CVE-er siste 7 dager` : 'Nye sårbarheter');
  const score = (s) => (typeof s === 'number' ? s.toFixed(1).replace('.', ',') : '–');
</script>

<div class="slide">
  <SlideHead number="04" {title} note="Publisert i National Vulnerability Database, fordelt på alvorlighetsgrad. Trykk på en grad under grafen for å vise bare den." />
  <div class="grid">
    <Card title={range === '1y' ? 'Publisert per måned' : 'Publisert per dag'} meta={showing} delay={500} state={st('nvd')}>
      <div class="split">
        <div class="range" role="group" aria-label="Tidsrom">
          <button class:on={range === '7d'} aria-pressed={range === '7d'} onclick={() => setRange('7d')}>7 dager</button>
          <button class:on={range === '1y'} aria-pressed={range === '1y'} onclick={() => setRange('1y')} disabled={!arr(year?.months).length}>1 år</button>
        </div>
        {#key range}
          <div class="chart"><Columns series={daily} width={820} height={300} fontSize={range === '1y' ? 15 : 17} delay={100} values labelOf={range === '1y' ? monthLabel : null} /></div>
        {/key}
        <SeverityBar counts={range === '1y' ? yearCounts : nvd?.bySeverity} delay={1100} {selected} ontoggle={toggle} />
      </div>
    </Card>
    <Card title="Høyest score" meta="CVSS ≥ 9,0 · EPSS fra FIRST" delay={600} state={st('nvd')}>
      <ListPane bind:q placeholder="Søk i kritiske CVE-er" hint={q.trim().length >= 3 ? `${crit.length} treff` : ''}>
      {#if crit.length}
        <div class="crit list">
          {#each crit as c, i (c.cve)}
            <div class="item tap" class:gone={c.removed} class:fresh={fresh.has(c.cve)} in:rise|global={{ delay: 800 + Math.min(i, 6) * 100, y: 20 }}
              role="button" tabindex="0" onclick={() => open?.(nvdDetail(c), crit.map((x) => () => nvdDetail(x)), i)} onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && open?.(nvdDetail(c), crit.map((x) => () => nvdDetail(x)), i)}>
              <div class="score">{score(c.score)}</div>
              <div class="body">
                <div class="top"><span class="id">{c.cve}{#if c.removed}<span class="gone-tag">{goneText(c.removedAt)}</span>{/if}</span><span class="when">{ago(c.published, now)}</span></div>
                <p>{c.description || c.summary}</p>
              </div>
              <div class="e"><Epss value={c.epss} delay={1100 + Math.min(i, 6) * 100} /></div>
            </div>
          {/each}
        </div>
      {:else}
        <p class="na">{q.trim().length >= 3 ? 'Ingen treff.' : 'Ingen kritiske CVE-er i perioden, eller kilden er utilgjengelig.'}</p>
      {/if}
      </ListPane>
    </Card>
  </div>
</div>

<style>
  .slide { height: 100%; display: flex; flex-direction: column; }
  .grid { flex: 1; min-height: 0; display: grid; grid-template-columns: 860px 1fr; gap: 56px; }
  .split { height: 100%; display: grid; grid-template-rows: auto 1fr auto; gap: 18px; }
  .range { display: flex; gap: 0; }
  .range button {
    all: unset;
    box-sizing: border-box;
    min-height: 52px;
    padding: 0 22px;
    border: 1px solid var(--rule);
    font-size: 18px;
    color: var(--paper-2);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .range button + button { border-left: 0; }
  .range button.on { background: var(--paper); color: var(--bg); border-color: var(--paper); }
  .range button:disabled { opacity: 0.35; cursor: default; }
  .range button:active:not(:disabled) { background: var(--rule-soft); }
  .chart { min-height: 0; }
  .crit { list-style: none; margin: 0; padding: 0; }
  .crit .item { display: grid; grid-template-columns: 3.2em 1fr 6.5em; gap: 1em; align-items: start; padding: 0.7em 0; border-bottom: 1px solid var(--rule-soft); }
  .crit .item:first-child { padding-top: 0; }
  .crit .item:last-child { border-bottom: 0; }
  .score { font-size: 1.8em; font-weight: 300; font-stretch: 112%; color: var(--signal); font-variant-numeric: tabular-nums; line-height: 1.1; }
  .top { display: flex; justify-content: space-between; gap: 1em; }
  .id { font-weight: 650; }
  .when { color: var(--muted); font-size: 0.8em; white-space: nowrap; }
  p { margin: 0.25em 0 0; font-size: 0.82em; color: var(--muted); line-height: 1.4; }
  .na { color: var(--muted); margin: 0; }
  .crit .item.fresh { animation: fresh 6s ease-out; }
  .gone, .gone :global(*) { color: #d98c97 !important; font-style: italic; }
  .gone-tag { font-size: 0.72em; font-style: italic; color: #d98c97; margin-left: 0.6em; white-space: nowrap; }
  .tap { cursor: pointer; -webkit-tap-highlight-color: transparent; transition: background 0.15s; }
  .tap:active { background: var(--rule-soft); }
  @keyframes fresh { from { background: var(--signal-soft); } to { background: transparent; } }
</style>
