<script>
  import SlideHead from '../lib/SlideHead.svelte';
  import Card from '../lib/Card.svelte';
  import Columns from '../lib/Columns.svelte';
  import BarList from '../lib/BarList.svelte';
  import { getContext } from 'svelte';
  import { arr, fmt, country, loadSearch } from '../lib/util.js';
  import { victimListDetail } from '../lib/details.js';

  const open = getContext('openDetail');
  const NORDIC = ['NO', 'SE', 'DK', 'FI', 'IS'];

  // The full 30-day victim list lives in the search index, loaded on first tap.
  async function victims30() {
    const cutoff = Date.now() - 30 * 864e5;
    try {
      const s = await loadSearch(data.generatedAt);
      const list = arr(s.ransomware).filter((v) => Date.parse(v.discovered) >= cutoff);
      if (list.length) return list;
      throw new Error('empty');
    } catch {
      return [...arr(data?.ransomware?.recent), ...arr(data?.ransomware?.nordic30d)];
    }
  }
  async function show(kind, name) {
    const all = await victims30();
    const match = all.filter((v) => (kind === 'group' ? v.group === name : kind === 'country' ? v.country === name : v.sector === name));
    const title = kind === 'country' ? country(name) : name;
    const what = kind === 'group' ? 'Gruppe' : kind === 'country' ? 'Land' : 'Sektor';
    open?.(victimListDetail(title, `${what} · ${match.length} ofre siste 30 dager`, match));
  }

  let { data, st } = $props();
  const rw = $derived(data?.ransomware);
  const top = $derived(arr(rw?.topGroups30d)[0]?.name);
  const title = $derived(rw ? `${fmt(rw.last30d)} ofre siste 30 dager${top ? `, flest fra ${top}` : ''}` : 'Ransomware');
  const sectors = $derived(arr(rw?.topSectors30d).filter((s) => s.name && !/not found|unknown/i.test(s.name)));
</script>

<div class="slide">
  <SlideHead number="03" {title} note="Ofre publisert på ransomware-gruppenes lekkasjesider, samlet av ransomware.live. Datoen er når de ble publisert. Trykk på en gruppe, et land eller en sektor for å se ofrene." />
  <div class="grid">
    <Card title="Ofre per dag" meta="Siste 30 dager" delay={500} state={st('ransomware')} area="chart">
      <div class="fill"><Columns series={rw?.daily} width={1120} height={300} fontSize={16} delay={700} highlightLast average /></div>
    </Card>
    <Card title="Mest aktive grupper" meta="30 dager" delay={600} state={st('ransomware')} area="groups">
      <BarList items={rw?.topGroups30d} limit={9} delay={800} onselect={(g) => show('group', g)} />
    </Card>
    <Card title="Land" meta="30 dager" delay={700} state={st('ransomware')} area="countries">
      <BarList items={rw?.topCountries30d} label={country} tone="slate" limit={5} delay={900} highlight={(c) => NORDIC.includes(c)} onselect={(c) => show('country', c)} />
    </Card>
    <Card title="Sektorer" meta="30 dager" delay={800} state={st('ransomware')} area="sectors">
      <BarList items={sectors} tone="slate" limit={5} delay={1000} onselect={(x) => show('sector', x)} />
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
