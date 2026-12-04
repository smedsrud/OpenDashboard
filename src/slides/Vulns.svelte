<script>
  import { rise } from '../lib/motion.js';
  import SlideHead from '../lib/SlideHead.svelte';
  import Card from '../lib/Card.svelte';
  import Columns from '../lib/Columns.svelte';
  import SeverityBar from '../lib/SeverityBar.svelte';
  import Epss from '../lib/Epss.svelte';
  import { getContext } from 'svelte';
  import { arr, uniqBy, fmt, ago } from '../lib/util.js';
  import { nvdDetail } from '../lib/details.js';
  const open = getContext('openDetail');

  let { data, fresh, now, st } = $props();
  const nvd = $derived(data?.nvd);
  const daily = $derived(arr(nvd?.daily).map((d) => ({ date: d.date, count: d.count, overlay: d.critical })));
  const crit = $derived(uniqBy(nvd?.critical, (c) => c.cve).slice(0, 5));
  const title = $derived(nvd ? `${fmt(nvd.bySeverity?.CRITICAL)} kritiske av ${fmt(nvd.total)} nye CVE-er siste 7 dager` : 'Nye sårbarheter');
  const score = (s) => (typeof s === 'number' ? s.toFixed(1).replace('.', ',') : '–');
</script>

<div class="slide">
  <SlideHead number="04" kicker="Nye sårbarheter · NVD" {title} note="Publisert i National Vulnerability Database. Rødt viser andelen med kritisk CVSS-score." />
  <div class="grid">
    <Card title="Publisert per dag" meta="Siste 7 dager" delay={500} state={st('nvd')}>
      <div class="split">
        <div class="chart"><Columns series={daily} width={820} height={360} fontSize={17} delay={700} values /></div>
        <SeverityBar counts={nvd?.bySeverity} delay={1100} />
      </div>
    </Card>
    <Card title="Høyest score" meta="CVSS ≥ 9,0 · EPSS fra FIRST" delay={600} state={st('nvd')}>
      {#if crit.length}
        <div class="crit list">
          {#each crit as c, i (c.cve)}
            <div class="item tap" class:fresh={fresh.has(c.cve)} in:rise|global={{ delay: 800 + i * 100, y: 20 }}
              role="button" tabindex="0" onclick={() => open?.(nvdDetail(c))} onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && open?.(nvdDetail(c))}>
              <div class="score">{score(c.score)}</div>
              <div class="body">
                <div class="top"><span class="id">{c.cve}</span><span class="when">{ago(c.published, now)}</span></div>
                <p>{c.summary}</p>
              </div>
              <div class="e"><Epss value={c.epss} delay={1100 + i * 100} /></div>
            </div>
          {/each}
        </div>
      {:else}
        <p class="na">Ingen kritiske CVE-er i perioden, eller kilden er utilgjengelig.</p>
      {/if}
    </Card>
  </div>
</div>

<style>
  .slide { height: 100%; display: flex; flex-direction: column; }
  .grid { flex: 1; min-height: 0; display: grid; grid-template-columns: 860px 1fr; gap: 56px; }
  .split { height: 100%; display: grid; grid-template-rows: 1fr auto; gap: 26px; }
  .chart { min-height: 0; }
  .crit { list-style: none; margin: 0; padding: 0; }
  .crit .item { display: grid; grid-template-columns: 3.2em 1fr 6.5em; gap: 1em; align-items: start; padding: 0.7em 0; border-bottom: 1px solid var(--rule-soft); }
  .crit .item:first-child { padding-top: 0; }
  .crit .item:last-child { border-bottom: 0; }
  .score { font-size: 1.8em; font-weight: 300; font-stretch: 112%; color: var(--signal); font-variant-numeric: tabular-nums; line-height: 1.1; }
  .top { display: flex; justify-content: space-between; gap: 1em; }
  .id { font-weight: 650; }
  .when { color: var(--muted); font-size: 0.8em; white-space: nowrap; }
  p { margin: 0.25em 0 0; font-size: 0.82em; color: var(--muted); line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .na { color: var(--muted); margin: 0; }
  .crit .item.fresh { animation: fresh 6s ease-out; }
  .tap { cursor: pointer; -webkit-tap-highlight-color: transparent; transition: background 0.15s; }
  .tap:active { background: var(--rule-soft); }
  @keyframes fresh { from { background: var(--signal-soft); } to { background: transparent; } }
</style>
