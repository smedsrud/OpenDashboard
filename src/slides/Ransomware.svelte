<script>
  import SlideHead from '../lib/SlideHead.svelte';
  import Card from '../lib/Card.svelte';
  import Columns from '../lib/Columns.svelte';
  import BarList from '../lib/BarList.svelte';
  import { arr, fmt, country } from '../lib/util.js';

  let { data, st } = $props();
  const rw = $derived(data?.ransomware);
  const top = $derived(arr(rw?.topGroups30d)[0]?.name);
  const title = $derived(rw ? `${fmt(rw.last30d)} påstander siste 30 dager${top ? `, flest fra ${top}` : ''}` : 'Ransomware');
  const sectors = $derived(arr(rw?.topSectors30d).filter((s) => s.name && !/not found|unknown/i.test(s.name)));
</script>

<div class="slide">
  <SlideHead number="03" kicker="Ransomware" {title} note="Påstander publisert på lekkasjesider, samlet av ransomware.live. Ikke verifisert, og datoen viser når påstanden ble oppdaget." />
  <div class="grid">
    <Card title="Påstander per dag" meta="Siste 30 dager" delay={500} state={st('ransomware')} area="chart">
      <div class="fill"><Columns series={rw?.daily} width={1120} height={300} fontSize={16} delay={700} highlightLast average /></div>
    </Card>
    <Card title="Mest aktive grupper" meta="30 dager" delay={600} state={st('ransomware')} area="groups">
      <BarList items={rw?.topGroups30d} limit={9} delay={800} />
    </Card>
    <Card title="Land" meta="30 dager" delay={700} state={st('ransomware')} area="countries">
      <BarList items={rw?.topCountries30d} label={country} tone="slate" limit={5} delay={900} highlight={(c) => ['NO', 'SE', 'DK', 'FI', 'IS'].includes(c)} />
    </Card>
    <Card title="Sektorer" meta="30 dager" delay={800} state={st('ransomware')} area="sectors">
      <BarList items={sectors} tone="slate" limit={5} delay={1000} />
    </Card>
  </div>
</div>

<style>
  .slide { height: 100%; display: flex; flex-direction: column; }
  .grid {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: 1fr 1fr 620px;
    grid-template-rows: 1fr 1fr;
    grid-template-areas: 'chart chart groups' 'countries sectors groups';
    gap: 44px 56px;
  }
  .grid :global(.chart) { grid-area: chart; }
  .grid :global(.groups) { grid-area: groups; }
  .grid :global(.countries) { grid-area: countries; }
  .grid :global(.sectors) { grid-area: sectors; }
  .fill { height: 100%; }
</style>
