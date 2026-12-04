<script>
  // Live search across the whole KEV catalogue, critical/high CVEs from NVD, ransomware
  // claims (60 days) and advisories. Starts at 3 characters. Everything stays in the browser.
  import { onMount } from 'svelte';
  import { fade, fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import Scroll from './Scroll.svelte';
  import { loadSearch, arr, yearDate, ago, country, productName } from './util.js';
  import { kevDetail, nvdDetail, victimDetail, advisoryDetail } from './details.js';

  let { data, onopen, onclose } = $props();

  const MIN = 3;
  const PER_GROUP = 40;
  let query = $state('');
  let term = $state('');
  let index = $state(null);
  let loadError = $state('');
  let input;

  onMount(() => {
    input?.focus();
    loadSearch(data.generatedAt)
      .then((d) => (index = build(d)))
      .catch(() => {
        loadError = 'Fullt søk er ikke tilgjengelig. Søker i det som vises på skjermen.';
        index = build({ kev: data.kev?.recent, nvd: data.nvd?.critical, ransomware: data.ransomware?.recent });
      });
  });

  let debounce;
  $effect(() => {
    const q = query;
    clearTimeout(debounce);
    debounce = setTimeout(() => (term = q.trim().toLowerCase()), 120);
    return () => clearTimeout(debounce);
  });

  const hay = (...parts) => parts.filter(Boolean).join(' ').toLowerCase();

  function build(d) {
    const victims = new Map();
    for (const v of [...arr(d.ransomware), ...arr(data.ransomware?.nordic30d), ...arr(data.ransomware?.recent)]) {
      const k = `${v.group}|${v.victim}`;
      if (!victims.has(k)) victims.set(k, v);
    }
    return [
      {
        id: 'kev', label: 'Kjent utnyttet (CISA KEV)',
        items: arr(d.kev).map((r) => ({
          key: r.cve, h: hay(r.cve, r.vendor, r.product, r.name, r.description, ...(r.cwes || [])),
          title: productName(r.vendor, r.product), sub: `${r.cve} · ${r.name}`, aside: yearDate(r.dateAdded),
          flag: r.ransomware ? 'Ransomware' : '', detail: () => kevDetail(r),
        })),
      },
      {
        id: 'nvd', label: 'Nye sårbarheter, kritisk og høy (NVD, 7 dager)',
        items: arr(d.nvd).map((c) => ({
          key: c.cve, h: hay(c.cve, c.description, c.summary, ...(c.cwes || [])),
          title: c.cve, sub: c.description || c.summary, aside: typeof c.score === 'number' ? `CVSS ${c.score.toFixed(1).replace('.', ',')}` : '',
          flag: '', detail: () => nvdDetail(c),
        })),
      },
      {
        id: 'rw', label: 'Ransomware-påstander (60 dager)',
        items: [...victims.values()].map((v) => ({
          key: `${v.group}|${v.victim}`, h: hay(v.victim, v.group, v.sector, v.country, country(v.country), v.description),
          title: v.victim, sub: [v.group, country(v.country), v.sector].filter(Boolean).join(' · '), aside: ago(v.discovered),
          flag: '', detail: () => victimDetail(v),
        })),
      },
      {
        id: 'adv', label: 'Varsler',
        items: arr(data.advisories?.items).map((a) => ({
          key: `${a.source}|${a.title}`, h: hay(a.source, a.title, a.description),
          title: a.title, sub: a.source, aside: ago(a.published), flag: '', detail: () => advisoryDetail(a),
        })),
      },
    ];
  }

  const results = $derived.by(() => {
    if (!index || term.length < MIN) return [];
    const words = term.split(/\s+/).filter(Boolean);
    return index
      .map((g) => {
        const hits = g.items.filter((it) => words.every((w) => it.h.includes(w)));
        return { ...g, total: hits.length, hits: hits.slice(0, PER_GROUP) };
      })
      .filter((g) => g.total);
  });
  const count = $derived(results.reduce((s, g) => s + g.total, 0));
</script>

<div class="overlay" transition:fade={{ duration: 200 }}>
  <div class="top" in:fly={{ y: -30, duration: 350, easing: cubicOut }}>
    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 L21 21" /></svg>
    <input
      bind:this={input}
      bind:value={query}
      type="search"
      inputmode="search"
      autocomplete="off"
      spellcheck="false"
      maxlength="80"
      placeholder="Søk etter CVE, leverandør, produkt, gruppe eller virksomhet"
      aria-label="Søk"
    />
    {#if query}
      <button class="clear" onclick={() => { query = ''; input?.focus(); }} aria-label="Tøm søk">Tøm</button>
    {/if}
    <button class="close" onclick={onclose} aria-label="Lukk søk">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5 L19 19 M19 5 L5 19" /></svg>
    </button>
  </div>

  <div class="status">
    {#if !index}Laster søkeindeks …
    {:else if term.length < MIN}Skriv minst {MIN} tegn.
    {:else if !count}Ingen treff for «{term}».
    {:else}{count} treff{/if}
    {#if loadError}<span class="warn">{loadError}</span>{/if}
  </div>

  <div class="results">
    <Scroll>
      {#each results as g (g.id)}
        <section>
          <h3 class="caps">{g.label}<span>{g.total > g.hits.length ? `${g.hits.length} av ${g.total}` : g.total}</span></h3>
          {#each g.hits as it, j (it.key)}
            <div class="hit" role="button" tabindex="0" onclick={() => onopen(it.detail(), g.hits.map((h) => h.detail), j)} onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && onopen(it.detail(), g.hits.map((h) => h.detail), j)}>
              <div class="main">
                <div class="title">{it.title}{#if it.flag}<span class="flag caps">{it.flag}</span>{/if}</div>
                {#if it.sub}<div class="sub">{it.sub}</div>{/if}
              </div>
              <span class="aside">{it.aside}</span>
            </div>
          {/each}
        </section>
      {/each}
    </Scroll>
  </div>
</div>

<style>
  .overlay {
    position: absolute;
    inset: 0;
    z-index: 15;
    background: var(--bg);
    display: grid;
    grid-template-rows: auto auto minmax(0, 1fr);
    padding: 40px 64px 32px;
    font-size: 22px;
  }
  .top { display: flex; align-items: center; gap: 18px; border-bottom: 2px solid var(--paper); padding-bottom: 14px; }
  .icon { width: 40px; height: 40px; fill: none; stroke: var(--paper); stroke-width: 2; flex: none; }
  input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: transparent;
    font: inherit;
    font-size: 44px;
    font-weight: 500;
    letter-spacing: -0.02em;
    color: var(--paper);
    padding: 10px 0;
  }
  input::placeholder { color: var(--faint); }
  input::-webkit-search-cancel-button { display: none; }
  .clear, .close {
    flex: none;
    height: 64px;
    border: 1px solid var(--rule);
    background: var(--bg);
    font: inherit;
    font-size: 16px;
    color: var(--paper);
    cursor: pointer;
    padding: 0 20px;
    -webkit-tap-highlight-color: transparent;
  }
  .close { width: 64px; padding: 0; display: grid; place-items: center; }
  .close svg { width: 28px; height: 28px; stroke: var(--paper); stroke-width: 2; fill: none; }
  .clear:active, .close:active { background: var(--rule-soft); }
  .status { padding: 16px 0 8px; font-size: 17px; color: var(--muted); }
  .warn { margin-left: 16px; color: var(--ochre); }
  .results { position: relative; min-height: 0; }
  section { margin-top: 26px; }
  section:first-child { margin-top: 8px; }
  h3 { display: flex; justify-content: space-between; font-size: 14px; color: var(--paper); border-bottom: 1px solid var(--rule); padding-bottom: 10px; margin: 0; }
  h3 span { color: var(--muted); font-weight: 500; }
  .hit {
    display: flex;
    gap: 24px;
    align-items: baseline;
    padding: 14px 0;
    border-bottom: 1px solid var(--rule-soft);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .hit:active { background: var(--rule-soft); }
  .main { flex: 1; min-width: 0; }
  .title { font-weight: 600; }
  .sub { margin-top: 4px; font-size: 0.8em; color: var(--muted); line-height: 1.4; }
  .aside { color: var(--muted); font-size: 0.8em; white-space: nowrap; }
  .flag { font-size: 12px; margin-left: 12px; color: var(--signal); vertical-align: 2px; }
</style>
