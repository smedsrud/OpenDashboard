<script>
  import SlideHead from '../lib/SlideHead.svelte';
  import BigNumber from '../lib/BigNumber.svelte';
  import Card from '../lib/Card.svelte';
  import Columns from '../lib/Columns.svelte';
  import KevRows from '../lib/KevRows.svelte';
  import ListPane from '../lib/ListPane.svelte';
  import { arr, n, fmt, fullDate, filterList, loadSearch } from '../lib/util.js';

  let { data, fresh, st } = $props();
  const kev = $derived(data?.kev);
  const weekly = $derived(arr(kev?.weekly).slice(-16).map((w) => ({ date: w.week, count: w.count })));
  // The list shows the latest 40. A search covers the whole catalogue (loaded on first search).
  let q = $state('');
  let catalogue = $state(null);
  const searching = $derived(q.trim().length >= 3);
  $effect(() => {
    if (searching && !catalogue) {
      loadSearch(data.generatedAt).then((s) => (catalogue = arr(s.kev))).catch(() => (catalogue = arr(kev?.recent)));
    }
  });
  const rows = $derived(searching
    ? filterList(catalogue ?? arr(kev?.recent), q, (r) => [r.cve, r.vendor, r.product, r.name, r.description, ...(r.cwes || [])])
    : arr(kev?.recent));
  const title = $derived(kev ? `${fmt(kev.added7d)} nye sårbarheter bekreftet utnyttet siste 7 dager` : 'Bekreftet utnyttede sårbarheter');
</script>

<div class="slide">
  <SlideHead number="02" {title} note={`Sortert etter dato lagt til. EPSS angir sannsynlighet for utnyttelse de neste 30 dagene. Katalog oppdatert ${fullDate(kev?.sourceUpdated)}.`} />
  <div class="grid">
    <Card delay={500} state={st('kev')}>
      <ListPane bind:q placeholder="Søk i hele KEV-katalogen: CVE, leverandør, produkt" hint={searching ? `${rows.length} treff` : ''}>
        {#if searching && !rows.length}<p class="none">Ingen treff.</p>{/if}
        <KevRows {rows} {fresh} limit={searching ? 200 : 40} delay={searching ? 0 : 650} />
      </ListPane>
    </Card>
    <div class="side">
      <BigNumber label="Totalt i katalogen" value={n(kev?.total)} sub={`${fmt(kev?.ransomwareTotal)} kjent brukt i ransomware`} size="m" delay={600} unavailable={!kev} />
      <Card title="Nye per uke" meta="Siste 16 uker" delay={700} state={st('kev')}>
        <div class="chart"><Columns series={weekly} width={560} height={330} fontSize={17} delay={900} highlightLast /></div>
      </Card>
    </div>
  </div>
</div>

<style>
  .slide { height: 100%; display: flex; flex-direction: column; }
  .grid { flex: 1; min-height: 0; display: grid; grid-template-columns: 1fr 600px; gap: 56px; }
  .side { display: grid; grid-template-rows: auto 1fr; gap: 56px; min-height: 0; }
  .chart { height: 100%; }
  .none { color: var(--muted); font-size: 20px; }
</style>
