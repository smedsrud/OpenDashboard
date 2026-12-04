<script>
  import SlideHead from '../lib/SlideHead.svelte';
  import Card from '../lib/Card.svelte';
  import FeedList from '../lib/FeedList.svelte';
  import ListPane from '../lib/ListPane.svelte';
  import { arr, ago, country, filterList } from '../lib/util.js';
  import { advisoryDetail, victimDetail } from '../lib/details.js';

  let { data, fresh, now, st } = $props();
  const rw = $derived(data?.ransomware);
  const nordic = $derived(arr(rw?.nordic30d));
  const nordicLive = $derived(nordic.filter((v) => !v.removed));
  const norway = $derived(nordicLive.filter((v) => v.country === 'NO').length);
  let qv = $state('');
  let qa = $state('');
  const victims = $derived(filterList(nordic, qv, (v) => [v.victim, v.group, v.sector, country(v.country), v.description]).map((v) => ({
    key: `${v.group}|${v.victim}`, title: v.victim, badge: country(v.country),
    meta: [v.group, v.sector].filter(Boolean).join(' · '), aside: ago(v.discovered, now), gone: v.removed ? v.removedAt : null, detail: () => victimDetail(v),
  })));
  const adv = $derived(filterList(arr(data?.advisories?.items), qa, (a) => [a.source, a.title, a.description]).map((a) => ({ key: `${a.source}|${a.title}`, title: a.title, badge: a.source, aside: ago(a.published, now), detail: () => advisoryDetail(a) })));
  const title = $derived(rw ? `${nordicLive.length} nordiske virksomheter oppgitt som ofre siste 30 dager${norway ? `, ${norway} i Norge` : ''}` : 'Norden');
</script>

<div class="slide">
  <SlideHead number="05" {title} note="Virksomheter oppgitt som ofre på ransomware-gruppenes lekkasjesider, og varsler fra NSM, CERT-EU og CISA." />
  <div class="grid">
    <Card title="Nordiske ofre" meta="Siste 30 dager" delay={500} state={st('ransomware')}>
      <ListPane bind:q={qv} placeholder="Søk blant nordiske ofre"><FeedList items={victims} {fresh} limit={30} delay={700} empty={qv.trim().length >= 3 ? 'Ingen treff.' : 'Ingen nordiske ofre siste 30 dager'} /></ListPane>
    </Card>
    <Card title="Varsler og nyheter" meta={arr(data?.advisories?.feeds).map((f) => f.source + (f.ok ? '' : ' (feil)')).join(' · ')} delay={600} state={st('advisories')}>
      <ListPane bind:q={qa} placeholder="Søk i varsler"><FeedList items={adv} {fresh} limit={24} delay={800} empty={qa.trim().length >= 3 ? 'Ingen treff.' : 'Ingen varsler tilgjengelig'} /></ListPane>
    </Card>
  </div>
</div>

<style>
  .slide { height: 100%; display: flex; flex-direction: column; }
  .grid { flex: 1; min-height: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 56px; }
</style>
