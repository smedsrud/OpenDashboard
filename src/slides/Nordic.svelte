<script>
  import SlideHead from '../lib/SlideHead.svelte';
  import Card from '../lib/Card.svelte';
  import FeedList from '../lib/FeedList.svelte';
  import Scroll from '../lib/Scroll.svelte';
  import { arr, ago, country } from '../lib/util.js';
  import { advisoryDetail, victimDetail } from '../lib/details.js';

  let { data, fresh, now, st } = $props();
  const rw = $derived(data?.ransomware);
  const nordic = $derived(arr(rw?.nordic30d));
  const norway = $derived(nordic.filter((v) => v.country === 'NO').length);
  const victims = $derived(nordic.map((v) => ({
    key: `${v.group}|${v.victim}`, title: v.victim, badge: country(v.country),
    meta: [v.group, v.sector].filter(Boolean).join(' · '), aside: ago(v.discovered, now), detail: () => victimDetail(v),
  })));
  const adv = $derived(arr(data?.advisories?.items).map((a) => ({ key: `${a.source}|${a.title}`, title: a.title, badge: a.source, aside: ago(a.published, now), detail: () => advisoryDetail(a) })));
  const title = $derived(rw ? `${nordic.length} nordiske virksomheter oppgitt som ofre siste 30 dager${norway ? `, ${norway} i Norge` : ''}` : 'Norden');
</script>

<div class="slide">
  <SlideHead number="05" {title} note="Påstander fra lekkasjesider er ikke verifisert. Varsler fra NSM, CERT-EU og CISA." />
  <div class="grid">
    <Card title="Påstander mot nordiske virksomheter" meta="Siste 30 dager" delay={500} state={st('ransomware')}>
      <Scroll><FeedList items={victims} {fresh} limit={30} delay={700} empty="Ingen nordiske påstander siste 30 dager" /></Scroll>
    </Card>
    <Card title="Varsler og nyheter" meta={arr(data?.advisories?.feeds).map((f) => f.source + (f.ok ? '' : ' (feil)')).join(' · ')} delay={600} state={st('advisories')}>
      <Scroll><FeedList items={adv} {fresh} limit={24} delay={800} empty="Ingen varsler tilgjengelig" /></Scroll>
    </Card>
  </div>
</div>

<style>
  .slide { height: 100%; display: flex; flex-direction: column; }
  .grid { flex: 1; min-height: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 56px; }
</style>
