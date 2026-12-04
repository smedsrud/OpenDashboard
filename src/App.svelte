<script>
  import { onMount } from 'svelte';
  import { fade } from 'svelte/transition';
  import Panel from './lib/Panel.svelte';
  import Kpi from './lib/Kpi.svelte';
  import BarList from './lib/BarList.svelte';
  import Columns from './lib/Columns.svelte';
  import KevTable from './lib/KevTable.svelte';
  import FeedList from './lib/FeedList.svelte';
  import SeverityBar from './lib/SeverityBar.svelte';
  import Epss from './lib/Epss.svelte';
  import { loadData, arr, uniqBy, n, fmt, ago, fullDate, time, country, safeUrl, nvdLink } from './lib/util.js';

  const POLL_MS = 60_000;

  let data = $state(null);
  let error = $state('');
  let now = $state(Date.now());
  let fresh = $state(new Set());
  let justUpdated = $state(false);
  let seen = null;

  const kev = $derived(data?.kev);
  const nvd = $derived(data?.nvd);
  const rw = $derived(data?.ransomware);
  const adv = $derived(data?.advisories);
  const st = (k) => data?.status?.[k]?.state ?? 'error';
  const fetched = (k) => data?.status?.[k]?.fetchedAt;

  const keysOf = (d) => new Set([
    ...arr(d?.kev?.recent).map((r) => r.cve),
    ...arr(d?.nvd?.critical).map((r) => r.cve),
    ...arr(d?.ransomware?.recent).map((r) => `${r.group}|${r.victim}`),
    ...arr(d?.advisories?.items).map((r) => `${r.source}|${r.title}`),
  ]);

  async function refresh() {
    try {
      const next = await loadData();
      error = '';
      if (data && next.generatedAt === data.generatedAt) return;
      const keys = keysOf(next);
      if (seen) {
        fresh = new Set([...keys].filter((k) => !seen.has(k)));
        justUpdated = true;
        setTimeout(() => { justUpdated = false; fresh = new Set(); }, 7000);
      }
      seen = keys;
      data = next;
    } catch (e) {
      error = data ? 'Fikk ikke hentet nye data, viser siste versjon.' : 'Kunne ikke laste data.';
    }
  }

  onMount(() => {
    refresh();
    const poll = setInterval(refresh, POLL_MS);
    const tick = setInterval(() => (now = Date.now()), 15_000);
    const onVisible = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(poll); clearInterval(tick); document.removeEventListener('visibilitychange', onVisible); };
  });

  const kevWeekly = $derived(arr(kev?.weekly).map((w) => ({ date: w.week, count: w.count })));
  const nvdDaily = $derived(arr(nvd?.daily).map((d) => ({ date: d.date, count: d.count, overlay: d.critical })));
  const rwDaily = $derived(arr(rw?.daily));
  const prev7 = $derived(rwDaily.slice(-14, -7).reduce((s, d) => s + n(d.count), 0));
  const rwTrend = $derived(prev7 ? Math.round(((n(rw?.last7d) - prev7) / prev7) * 100) : null);

  const advItems = $derived(arr(adv?.items).map((a) => ({
    key: `${a.source}|${a.title}`, title: a.title, href: a.url, badge: a.source, aside: ago(a.published, now),
  })));
  const criticalItems = $derived(uniqBy(nvd?.critical, (c) => c.cve).slice(0, 6).map((c) => ({
    key: c.cve, title: `${c.cve} · ${String(c.score ?? '–').replace('.', ',')}`, href: nvdLink(c.cve),
    meta: c.summary, aside: ago(c.published, now), epss: c.epss,
  })));
  const victimItems = (list) => arr(list).map((v) => ({
    key: `${v.group}|${v.victim}`, title: v.victim, href: safeUrl(v.url),
    meta: [v.group, country(v.country), v.sector].filter(Boolean).join(' · '), aside: ago(v.discovered, now),
  }));
</script>

<div class="page">
  <p class="stamp">created 4.12.26 12:34 - published 4.12.26 13:01</p>
  <header class="top">
    <div>
      <h1>Åpent trusselbilde</h1>
      <p class="lede">Utnyttede sårbarheter, nye CVE-er, ransomware-påstander og varsler fra åpne kilder.</p>
    </div>
    <div class="status" aria-live="polite">
      {#if data}
        <span class="dot" class:live={!error}></span>
        <span>Data generert {time(data.generatedAt)} · {ago(data.generatedAt, now)}</span>
        {#if justUpdated}<span class="pill" transition:fade={{ duration: 300 }}>Oppdatert</span>{/if}
      {:else if !error}
        <span>Laster …</span>
      {/if}
      {#if error}<span class="err">{error}</span>{/if}
    </div>
  </header>

  {#if data}
    <section class="kpis" aria-label="Nøkkeltall">
      <Kpi label="Nye i KEV, 30 dager" value={n(kev?.added30d)} sub={`${fmt(kev?.added7d)} siste 7 dager`} unavailable={!kev} />
      <Kpi label="Kritiske CVE-er, 7 dager" value={n(nvd?.bySeverity?.CRITICAL)} sub={`av ${fmt(nvd?.total)} publisert`} tone="alert" unavailable={!nvd} />
      <Kpi label="Ransomware-påstander, 7 dager" value={n(rw?.last7d)} sub={rwTrend === null ? `${fmt(rw?.last24h)} siste døgn` : `${rwTrend > 0 ? '+' : ''}${rwTrend} % mot uken før`} unavailable={!rw} />
      <Kpi label="Nordiske ofre, 30 dager" value={arr(rw?.nordic30d).length} sub="Norge, Sverige, Danmark, Finland, Island" tone="muted" unavailable={!rw} />
      <Kpi label="KEV totalt" value={n(kev?.total)} sub={`${fmt(kev?.ransomwareTotal)} kjent brukt i ransomware`} tone="muted" unavailable={!kev} />
    </section>

    <main class="grid">
      <Panel title="Patch nå: siste tillegg i CISA KEV" meta={`Katalog oppdatert ${fullDate(kev?.sourceUpdated)}`} state={st('kev')} span={8}>
        {#if kev}<KevTable rows={kev.recent} {fresh} />{:else}<p class="na">Kilden er utilgjengelig.</p>{/if}
      </Panel>

      <Panel title="Varsler og advisories" meta={arr(adv?.feeds).map((f) => f.source + (f.ok ? '' : ' (feil)')).join(' · ')} state={st('advisories')} span={4}>
        <FeedList items={advItems.slice(0, 12)} {fresh} empty="Ingen varsler tilgjengelig" />
      </Panel>

      <Panel title="Ransomware-påstander per dag, 30 dager" meta={`Hentet ${ago(fetched('ransomware'), now)}`} state={st('ransomware')} span={8}>
        {#if rw}
          <Columns series={rwDaily} valueLabel="påstander" height={190} />
          <p class="note">Påstander publisert på lekkasjesider, registrert av ransomware.live. Påstandene er ikke verifisert, og datoen viser når de ble oppdaget, ikke når angrepet skjedde.</p>
        {:else}<p class="na">Kilden er utilgjengelig.</p>{/if}
      </Panel>

      <Panel title="Mest aktive grupper, 30 dager" span={4} state={st('ransomware')} meta="Antall påstander">
        <BarList items={rw?.topGroups30d} />
      </Panel>

      <Panel title="Nye CVE-er per dag, 7 dager" meta={`NVD · hentet ${ago(fetched('nvd'), now)}`} state={st('nvd')} span={6}>
        {#if nvd}
          <Columns series={nvdDaily} valueLabel="publisert" overlayLabel="kritiske" height={170} />
          <div class="sev"><SeverityBar counts={nvd.bySeverity} /></div>
        {:else}<p class="na">Kilden er utilgjengelig.</p>{/if}
      </Panel>

      <Panel title="Mest berørte land, 30 dager" meta="Ransomware-påstander" state={st('ransomware')} span={3}>
        <BarList items={rw?.topCountries30d} label={country} tone="slate" />
      </Panel>

      <Panel title="Leverandører i KEV, 90 dager" meta="Antall nye oppføringer" state={st('kev')} span={3}>
        <BarList items={kev?.topVendors90d} tone="slate" />
      </Panel>

      <Panel title="Kritiske CVE-er siste 7 dager" meta="CVSS ≥ 9,0 · EPSS fra FIRST" state={st('nvd')} span={6}>
        {#if criticalItems.length}
          <ul class="crit">
            {#each criticalItems as c (c.key)}
              {@const href = safeUrl(c.href)}
              <li class:fresh={fresh.has(c.key)}>
                <div class="crit-main">
                  <div class="crit-top">
                    {#if href}<a {href} target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">{c.title}</a>{:else}<span>{c.title}</span>{/if}
                    <span class="aside">{c.aside}</span>
                  </div>
                  <p>{c.meta}</p>
                </div>
                <Epss value={c.epss} />
              </li>
            {/each}
          </ul>
        {:else}<p class="na">Ingen kritiske CVE-er i perioden, eller kilden er utilgjengelig.</p>{/if}
      </Panel>

      <Panel title="Nordiske ofre, 30 dager" meta="Påstander, ikke verifisert" state={st('ransomware')} span={3}>
        <FeedList items={victimItems(rw?.nordic30d)} {fresh} empty="Ingen nordiske påstander siste 30 dager" />
      </Panel>

      <Panel title="KEV-tillegg per uke" meta="Siste 26 uker" state={st('kev')} span={3}>
        <Columns series={kevWeekly} valueLabel="nye" width={300} height={210} />
      </Panel>

      <Panel title="Siste ransomware-påstander" meta="Alle land" state={st('ransomware')} span={6}>
        <FeedList items={victimItems(arr(rw?.recent).slice(0, 8))} {fresh} empty="Ingen data" />
      </Panel>

      <Panel title="Mest rammede sektorer, 30 dager" meta="Ransomware-påstander" state={st('ransomware')} span={6}>
        <BarList items={rw?.topSectors30d} tone="slate" />
      </Panel>
    </main>

    <footer>
      <ul class="sources">
        {#each Object.entries(data.status ?? {}) as [key, s] (key)}
          <li><span class="dot {s.state}"></span>{s.label}<span class="muted">{s.state === 'ok' ? `hentet ${ago(s.fetchedAt, now)}` : s.state === 'stale' ? `mellomlagret, ${ago(s.fetchedAt, now)}` : 'utilgjengelig'}</span></li>
        {/each}
      </ul>
      <p class="muted">Data hentes automatisk hvert femte minutt fra åpne kilder uten API-nøkler. Siden sjekker etter nye data hvert minutt. Flere kilder oppdateres sjeldnere: KEV på ukedager, EPSS daglig. <a href="https://github.com/smedsrud/opendashboard" rel="noopener noreferrer">Kildekode</a></p>
    </footer>
  {/if}
</div>

<style>
  .page { max-width: 1440px; margin: 0 auto; padding: 28px 32px 40px; }
  .stamp { margin: 0 0 14px; font-size: 12px; color: var(--muted); font-variant-numeric: tabular-nums; }
  .top { display: flex; justify-content: space-between; align-items: flex-end; gap: 24px; margin-bottom: 22px; flex-wrap: wrap; }
  h1 { font-size: 22px; font-weight: 650; letter-spacing: -0.015em; margin: 0; }
  .lede { margin: 4px 0 0; color: var(--muted); font-size: 13.5px; }
  .status { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: var(--muted); font-variant-numeric: tabular-nums; }
  .pill { background: var(--accent-soft); color: var(--accent); font-weight: 600; font-size: 11.5px; padding: 2px 8px; border-radius: 10px; }
  .err { color: var(--red); }
  .dot { width: 7px; height: 7px; border-radius: 50%; background: var(--line-strong); display: inline-block; flex: none; }
  .dot.live, .dot.ok { background: var(--green); }
  .dot.live { box-shadow: 0 0 0 3px var(--green-soft); }
  .dot.stale { background: var(--amber); }
  .dot.error { background: var(--red); }

  .kpis { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 14px; margin-bottom: 14px; }
  .grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 14px; }
  .grid :global(.span-8) { grid-column: span 8; }
  .grid :global(.span-6) { grid-column: span 6; }
  .grid :global(.span-4) { grid-column: span 4; }
  .grid :global(.span-3) { grid-column: span 3; }

  .note { font-size: 12px; color: var(--muted); margin: 10px 0 0; line-height: 1.5; }
  .na { font-size: 13px; color: var(--muted); margin: 0; }
  .sev { margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--line-soft); }

  .crit { list-style: none; padding: 0; margin: 0; }
  .crit li { display: grid; grid-template-columns: 1fr 72px; gap: 16px; padding: 9px 0; border-bottom: 1px solid var(--line-soft); align-items: start; }
  .crit li:first-child { padding-top: 0; }
  .crit li:last-child { border-bottom: 0; }
  .crit-top { display: flex; justify-content: space-between; gap: 8px; font-size: 13px; font-weight: 550; font-variant-numeric: tabular-nums; }
  .crit-top a { text-decoration: none; }
  .crit-top a:hover { text-decoration: underline; text-underline-offset: 2px; }
  .crit p { margin: 3px 0 0; font-size: 12px; color: var(--muted); line-height: 1.45; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .aside { color: var(--muted); font-weight: 400; font-size: 12px; white-space: nowrap; }
  .crit li.fresh { animation: fresh 6s ease-out; }
  @keyframes fresh { from { background: var(--accent-soft); } to { background: transparent; } }

  footer { margin-top: 26px; padding-top: 18px; border-top: 1px solid var(--line); font-size: 12px; }
  .sources { list-style: none; padding: 0; margin: 0 0 10px; display: flex; flex-wrap: wrap; gap: 8px 22px; }
  .sources li { display: flex; align-items: center; gap: 7px; color: var(--ink); }
  .muted { color: var(--muted); }
  footer p { margin: 0; line-height: 1.6; }

  @media (max-width: 1200px) {
    .kpis { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .grid :global(.span-8), .grid :global(.span-6) { grid-column: span 12; }
    .grid :global(.span-4), .grid :global(.span-3) { grid-column: span 6; }
  }
  @media (max-width: 700px) {
    .page { padding: 20px 16px 32px; }
    .kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .grid :global(.span-4), .grid :global(.span-3) { grid-column: span 12; }
  }
</style>
