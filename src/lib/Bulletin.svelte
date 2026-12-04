<script>
  // Weekend bulletin popup. Scrollable; every entry opens its detail (with swipe between entries).
  import { onMount } from 'svelte';
  import { fade, fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import Scroll from './Scroll.svelte';
  import { buildBulletin } from './bulletin.js';
  import { loadSearch, fullDate, shortDate, country } from './util.js';
  import { kevDetail, nvdDetail, victimDetail, advisoryDetail } from './details.js';

  let { data, onopen, onclose } = $props();
  let b = $state(null);

  onMount(() => {
    loadSearch(data.generatedAt)
      .then((s) => (b = buildBulletin(data, s)))
      .catch(() => (b = buildBulletin(data, null)));
  });

  const range = $derived(b ? `${fullDate(new Date(b.window.start).toISOString())} – ${fullDate(new Date(b.window.end).toISOString())}` : '');
  const score = (s) => (typeof s === 'number' ? s.toFixed(1).replace('.', ',') : '–');
  const openFrom = (list, make, i) => onopen(make(list[i]), list.map((x) => () => make(x)), i);
</script>

<div class="backdrop" transition:fade={{ duration: 250 }} onclick={onclose} role="presentation"></div>
<div class="panel" role="dialog" tabindex="-1" aria-modal="true" aria-label="Helgen som var" in:fly={{ y: 60, duration: 450, easing: cubicOut }} out:fly={{ y: 30, duration: 200 }}>
  <div class="bar">
    <span class="caps when">Helgebulletin · {range}</span>
    <button class="btn" onclick={onclose} aria-label="Lukk">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5 L19 19 M19 5 L5 19" /></svg>
    </button>
  </div>
  <h2>Helgen som var</h2>

  {#if !b}
    <p class="muted">Henter …</p>
  {:else}
    <Scroll fill={false}>
      <div class="body">
        <ul class="lead">
          {#each b.lead as line (line)}<li>{line}.</li>{/each}
        </ul>
        {#each b.notes as note (note)}<p class="note">{note}</p>{/each}

        {#if b.kevNew.length}
          <h3 class="caps">Lagt til i CISA KEV <span>{b.kevNew.length}</span></h3>
          {#each b.kevNew as r, i (r.cve)}
            <button class="row" onclick={() => openFrom(b.kevNew, kevDetail, i)}>
              <span class="main"><b>{b.label(r)}</b> <span class="muted">{r.cve} · {r.name}</span></span>
              <span class="aside">{r.ransomware ? 'Ransomware · ' : ''}{shortDate(r.dateAdded)}</span>
            </button>
          {/each}
        {/if}

        {#if b.crit.length}
          <h3 class="caps">Kritiske CVE-er <span>{b.crit.length}</span></h3>
          {#each b.crit.slice(0, 25) as c, i (c.cve)}
            <button class="row" onclick={() => openFrom(b.crit, nvdDetail, i)}>
              <span class="score">{score(c.score)}</span>
              <span class="main"><b>{c.cve}</b> <span class="muted">{c.description || c.summary}</span></span>
            </button>
          {/each}
          {#if b.crit.length > 25}<p class="muted more">+ {b.crit.length - 25} til</p>{/if}
        {/if}

        {#if b.victims.length}
          <h3 class="caps">Ransomware-ofre <span>{b.victims.length}</span></h3>
          {#each b.victims.slice(0, 40) as v, i (`${v.group}|${v.victim}`)}
            <button class="row" class:nordic={['NO', 'SE', 'DK', 'FI', 'IS'].includes(v.country)} onclick={() => openFrom(b.victims, victimDetail, i)}>
              <span class="main"><b>{v.victim}</b> <span class="muted">{[v.group, country(v.country), v.sector].filter(Boolean).join(' · ')}</span></span>
              <span class="aside">{shortDate(v.discovered)}</span>
            </button>
          {/each}
          {#if b.victims.length > 40}<p class="muted more">+ {b.victims.length - 40} til</p>{/if}
        {/if}

        {#if b.advisories.length}
          <h3 class="caps">Varsler <span>{b.advisories.length}</span></h3>
          {#each b.advisories as a, i (`${a.source}|${a.title}`)}
            <button class="row" onclick={() => openFrom(b.advisories, advisoryDetail, i)}>
              <span class="main"><b>{a.title}</b> <span class="muted">{a.source}</span></span>
              <span class="aside">{shortDate(a.published)}</span>
            </button>
          {/each}
        {/if}

        {#if b.gone.length}
          <h3 class="caps">Fjernet fra kildene <span>{b.gone.length}</span></h3>
          {#each b.gone as x (x.cve || `${x.group}|${x.victim}`)}
            <p class="gone">{x.cve ? `${x.cve}${x.vendor ? ` · ${b.label(x)}` : ''}` : `${x.victim} (${x.group})`}</p>
          {/each}
        {/if}
      </div>
    </Scroll>
  {/if}
</div>

<style>
  .backdrop { position: absolute; inset: 0; background: rgba(21, 19, 15, 0.35); z-index: 18; }
  .panel {
    position: absolute;
    left: 50%;
    top: 50%;
    translate: -50% -50%;
    width: 1360px;
    height: 920px;
    display: flex;
    flex-direction: column;
    background: var(--bg);
    border-top: 6px solid var(--paper);
    box-shadow: 0 30px 80px rgba(21, 19, 15, 0.25);
    z-index: 19;
    padding: 24px 56px 28px;
    font-size: 21px;
  }
  .bar { display: flex; justify-content: space-between; align-items: center; }
  .when { font-size: 13px; color: var(--muted); }
  .btn { all: unset; width: 64px; height: 64px; display: grid; place-items: center; border: 1px solid var(--rule); cursor: pointer; }
  .btn:active { background: var(--rule-soft); }
  .btn svg { width: 28px; height: 28px; stroke: var(--paper); stroke-width: 2; fill: none; }
  h2 { margin: 6px 0 18px; font-size: 52px; font-weight: 600; letter-spacing: -0.03em; padding-bottom: 20px; border-bottom: 2px solid var(--paper); }
  .body { padding-bottom: 24px; }
  .lead { margin: 4px 0 16px; padding: 0; list-style: none; display: grid; gap: 8px; }
  .lead li { font-size: 28px; font-weight: 500; letter-spacing: -0.01em; line-height: 1.3; }
  .lead li::before { content: '—'; color: var(--signal); margin-right: 12px; }
  .note { margin: 6px 0; color: var(--paper-2); line-height: 1.5; }
  h3 { display: flex; justify-content: space-between; font-size: 14px; margin: 34px 0 4px; padding-bottom: 10px; border-bottom: 1px solid var(--paper); }
  h3 span { color: var(--muted); }
  .row {
    all: unset;
    box-sizing: border-box;
    width: 100%;
    display: flex;
    gap: 20px;
    align-items: baseline;
    padding: 12px 0;
    border-bottom: 1px solid var(--rule-soft);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .row:active { background: var(--rule-soft); }
  .row.nordic b { color: var(--signal); }
  .main { flex: 1; min-width: 0; line-height: 1.4; }
  .main b { font-weight: 600; margin-right: 8px; }
  .muted { color: var(--muted); font-size: 0.88em; }
  .aside { color: var(--muted); font-size: 0.82em; white-space: nowrap; }
  .score { color: var(--signal); font-weight: 300; font-stretch: 112%; font-size: 1.4em; min-width: 2.2em; }
  .more { margin: 10px 0 0; }
  .gone { margin: 8px 0; color: #d98c97; font-style: italic; }
</style>
