<script>
  import SlideHead from '../lib/SlideHead.svelte';
  import BigNumber from '../lib/BigNumber.svelte';
  import Card from '../lib/Card.svelte';
  import Columns from '../lib/Columns.svelte';
  import FeedList from '../lib/FeedList.svelte';
  import ListPane from '../lib/ListPane.svelte';
  import { arr, n, fmt, ago, filterList } from '../lib/util.js';
  import { advisoryDetail } from '../lib/details.js';

  import { getContext } from 'svelte';
  let { data, fresh, now, st } = $props();
  const goto = getContext('goto');
  const kev = $derived(data?.kev);
  const nvd = $derived(data?.nvd);
  const rw = $derived(data?.ransomware);
  const prev7 = $derived(arr(rw?.daily).slice(-14, -7).reduce((s, d) => s + n(d.count), 0));
  const trend = $derived(prev7 ? Math.round(((n(rw?.last7d) - prev7) / prev7) * 100) : null);
  let qa = $state('');
  const adv = $derived(filterList(arr(data?.advisories?.items), qa, (a) => [a.source, a.title, a.description]).map((a) => ({ key: `${a.source}|${a.title}`, title: a.title, badge: a.source, aside: ago(a.published, now), detail: () => advisoryDetail(a) })));
</script>

<div class="slide">
  <SlideHead number="01" title="Trusselbildet akkurat nå" note="Bekreftet utnyttede sårbarheter, nye CVE-er og ofre publisert av ransomware-grupper" />

  <div class="kpis">
    <BigNumber label="Nye i CISA KEV, 7 dager" value={n(kev?.added7d)} sub={`${fmt(kev?.added30d)} siste 30 dager`} delay={500} unavailable={!kev} onclick={() => goto?.(1)} />
    <BigNumber label="Kritiske CVE-er, 7 dager" value={n(nvd?.bySeverity?.CRITICAL)} sub={`av ${fmt(nvd?.total)} nye CVE-er`} tone="signal" delay={600} unavailable={!nvd} onclick={() => goto?.(3, { severity: 'CRITICAL' })} />
    <BigNumber label="Ransomware-ofre, 7 dager" value={n(rw?.last7d)} sub={trend === null ? `${fmt(rw?.last24h)} siste døgn` : `${trend > 0 ? '+' : ''}${trend} % mot uken før`} delay={700} unavailable={!rw} onclick={() => goto?.(2)} />
    <BigNumber label="Nordiske ofre, 30 dager" value={arr(rw?.nordic30d).filter((v) => !v.removed).length} sub="Virksomheter i Norden" delay={800} unavailable={!rw} onclick={() => goto?.(4)} />
  </div>

  <div class="row">
    <Card title="Ransomware-ofre per dag" meta="Siste 30 dager" delay={900} state={st('ransomware')}>
      <div class="chart"><Columns series={rw?.daily} width={1060} height={360} fontSize={16} delay={1100} highlightLast average /></div>
    </Card>
    <Card title="Siste varsler" meta="NSM · CERT-EU · CISA" delay={1000} state={st('advisories')}>
      <ListPane bind:q={qa} placeholder="Søk i varsler"><FeedList items={adv} {fresh} limit={24} delay={1200} empty={qa.trim().length >= 3 ? 'Ingen treff.' : 'Ingen varsler tilgjengelig'} /></ListPane>
    </Card>
  </div>
</div>

<style>
  .slide { height: 100%; display: flex; flex-direction: column; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); border-top: 2px solid var(--paper); padding-top: 22px; }
  .kpis > :global(.fig + .fig) { border-left: 1px solid var(--rule); padding-left: 34px; }
  .row { flex: 1; min-height: 0; display: grid; grid-template-columns: 1.55fr 1fr; gap: 56px; margin-top: 44px; }
  .chart { height: 100%; }
</style>
