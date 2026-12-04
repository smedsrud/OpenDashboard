<script>
  import { flip } from 'svelte/animate';
  import { fly } from 'svelte/transition';
  import Epss from './Epss.svelte';
  import { uniqBy, shortDate, daysUntil, nvdLink } from './util.js';

  let { rows = [], fresh = new Set(), limit = 12 } = $props();
  const list = $derived(uniqBy(rows, (r) => r.cve).slice(0, limit));

  function due(d) {
    const left = daysUntil(d);
    if (left === null) return { text: '–', cls: '' };
    if (left < 0) return { text: shortDate(d), cls: 'over' };
    return { text: `${left} d`, cls: left <= 7 ? 'soon' : '' };
  }
</script>

<div class="wrap">
  <table>
    <thead>
      <tr>
        <th>Lagt til</th>
        <th>CVE</th>
        <th>Leverandør og produkt</th>
        <th class="hide-s">Sårbarhet</th>
        <th>EPSS</th>
        <th class="r" title="Frist for amerikanske føderale etater (BOD 22-01)">Frist</th>
      </tr>
    </thead>
    <tbody>
      {#each list as r (r.cve)}
        {@const d = due(r.dueDate)}
        {@const link = nvdLink(r.cve)}
        <tr class:fresh={fresh.has(r.cve)} animate:flip={{ duration: 500 }} in:fly={{ y: -8, duration: 450 }}>
          <td class="muted nowrap">{shortDate(r.dateAdded)}</td>
          <td class="nowrap mono">
            {#if link}<a href={link} target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">{r.cve}</a>{:else}{r.cve}{/if}
            {#if r.ransomware}<span class="tag" title="Kjent brukt i ransomware-kampanjer">Ransomware</span>{/if}
          </td>
          <td><span class="strong">{r.vendor}</span> <span class="muted">{r.product}</span></td>
          <td class="hide-s clip" title={r.name}>{r.name}</td>
          <td><Epss value={r.epss} /></td>
          <td class="r nowrap {d.cls}">{d.text}</td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  .wrap { overflow-x: auto; margin: 0 -4px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th {
    text-align: left;
    font-weight: 500;
    font-size: 11.5px;
    color: var(--muted);
    padding: 0 8px 8px;
    border-bottom: 1px solid var(--line);
    white-space: nowrap;
  }
  td { padding: 9px 8px; border-bottom: 1px solid var(--line-soft); vertical-align: middle; }
  tr:last-child td { border-bottom: 0; }
  .r { text-align: right; }
  .nowrap { white-space: nowrap; }
  .mono { font-variant-numeric: tabular-nums; }
  .muted { color: var(--muted); }
  .strong { font-weight: 550; }
  .clip { max-width: 280px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--ink-2); }
  .tag {
    margin-left: 6px;
    font-size: 10.5px;
    font-weight: 600;
    color: var(--red);
    background: var(--red-soft);
    padding: 1px 5px;
    border-radius: 3px;
    vertical-align: 1px;
  }
  .soon { color: var(--amber); font-weight: 600; }
  .over { color: var(--muted); }
  tr.fresh td { animation: fresh 6s ease-out; }
  @keyframes fresh { from { background: var(--accent-soft); } to { background: transparent; } }
  @media (max-width: 760px) { .hide-s { display: none; } }
</style>
