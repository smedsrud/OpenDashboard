<script>
  import { onMount, setContext } from 'svelte';
  import { fade } from 'svelte/transition';
  import { fit } from './lib/fit.js';
  import { slideIn, slideOut } from './lib/motion.js';
  import Ticker from './lib/Ticker.svelte';
  import Modal from './lib/Modal.svelte';
  import VKeyboard from './lib/VKeyboard.svelte';
  import Bulletin from './lib/Bulletin.svelte';
  import { bulletinTime } from './lib/bulletin.js';
  import { kb } from './lib/keyboard.svelte.js';
  import Overview from './slides/Overview.svelte';
  import Patch from './slides/Patch.svelte';
  import Ransomware from './slides/Ransomware.svelte';
  import Vulns from './slides/Vulns.svelte';
  import Nordic from './slides/Nordic.svelte';
  import { loadData, arr, ago, country, productName } from './lib/util.js';

  const SLIDES = [
    { id: 'overview', label: 'Situasjon', component: Overview },
    { id: 'patch', label: 'Kjent utnyttet', component: Patch },
    { id: 'ransomware', label: 'Ransomware', component: Ransomware },
    { id: 'vulns', label: 'Sårbarheter', component: Vulns },
    { id: 'nordic', label: 'Norden', component: Nordic },
  ];
  const SLIDE_MS = 16000;
  /* global __APP_VERSION__, __APP_UPDATED__ */
  const APP_VERSION = __APP_VERSION__;
  const APP_UPDATED = __APP_UPDATED__;
  // Same style as the rest of the line: 4.12.26 14:05 (Oslo time)
  function stampDate(iso) {
    const d = new Date(iso);
    if (!Number.isFinite(d.getTime())) return '';
    const p = Object.fromEntries(new Intl.DateTimeFormat('nb-NO', { timeZone: 'Europe/Oslo', day: 'numeric', month: 'numeric', year: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(d).map((x) => [x.type, x.value]));
    return `${p.day}.${p.month}.${p.year} ${p.hour}:${p.minute}`;
  }
  const POLL_MS = 60000;

  // Optional, read-only URL flags for testing a screen: ?slide=3 and ?pause
  const params = new URLSearchParams(location.search);
  const startAt = /^[1-5]$/.test(params.get('slide') ?? '') ? Number(params.get('slide')) - 1 : 0;

  let data = $state(null);
  let error = $state('');
  let now = $state(Date.now());
  let index = $state(startAt);   // page currently rendered
  let target = $state(startAt);  // page the navigation shows as active
  let dir = $state(1);     // 1 = forward (new page from the right), -1 = back
  let cycle = $state(0);   // restarts the progress bar
  let paused = $state(params.has('pause'));
  let detail = $state(null);
  let bulletin = $state(false);
  const showBulletinIcon = $derived(params.has('bulletin') || bulletinTime(now));
  let fresh = $state(new Set());
  let toast = $state(false);
  let seen = null;

  const st = (k) => data?.status?.[k]?.state ?? 'error';
  const Current = $derived(SLIDES[index].component);

  const clock = $derived(new Intl.DateTimeFormat('nb-NO', { hour: '2-digit', minute: '2-digit' }).format(now));
  const today = $derived(new Intl.DateTimeFormat('nb-NO', { weekday: 'long', day: 'numeric', month: 'long' }).format(now));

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
        if (fresh.size) { toast = true; setTimeout(() => (toast = false), 6000); }
        setTimeout(() => (fresh = new Set()), 9000);
      }
      seen = keys;
      data = next;
    } catch {
      error = data ? 'Får ikke hentet nye data' : 'Kunne ikke laste data';
    }
  }

  let timer;
  function schedule() {
    clearTimeout(timer);
    if (!paused && !detail && data) timer = setTimeout(() => go(1), SLIDE_MS);
  }
  // Pages slide horizontally in the direction of travel: forward comes in from the right.
  function show(i, direction) {
    if (i === target) return;
    dir = direction ?? (i > target ? 1 : -1);
    kb.open = false; // the keyboard belongs to a field on the page we are leaving
    target = i;
    index = i;
    cycle += 1;
    schedule();
  }
  const go = (step) => (intent = null, show((target + step + SLIDES.length) % SLIDES.length, step > 0 ? 1 : -1));

  function play() { paused = false; cycle += 1; schedule(); }
  function pause() { paused = true; clearTimeout(timer); }
  const toggle = () => (paused ? play() : pause());

  // Opening details always stops the rotation. It only starts again when someone presses play.
  // siblings: builder functions for the list the item was opened from, so the popup
  // can step to the next/previous item by swipe, arrow buttons or arrow keys.
  let siblings = $state([]);
  let pos = $state(0);
  let detailDir = $state(1);
  let history = $state([]); // earlier popups (a list behind a number) for the back button
  function openDetail(d, list = [], i = 0, { push = false } = {}) {
    if (!d) return;
    pause();
    history = push && detail ? [...history, { detail, siblings, pos }] : [];
    siblings = Array.isArray(list) ? list : [];
    pos = i;
    detailDir = 1;
    detail = d;
  }
  function openListItem(i) {
    const items = detail?.list || [];
    if (!items[i]) return;
    openDetail(items[i].open(), items.map((x) => x.open), i, { push: true });
  }
  function back() {
    const prev = history.at(-1);
    if (!prev) return;
    history = history.slice(0, -1);
    detailDir = -1;
    ({ detail, siblings, pos } = prev);
  }
  function stepDetail(step) {
    const next = pos + step;
    if (next < 0 || next >= siblings.length) return;
    detailDir = step;
    pos = next;
    detail = siblings[next]();
  }
  setContext('openDetail', openDetail);
  setContext('pause', pause);
  // Jump to a page from a tile, optionally with a starting filter (e.g. severity).
  let intent = $state(null);
  setContext('goto', (i, withIntent = null) => { pause(); intent = withIntent; show(i); });
  const closeDetail = () => { detail = null; siblings = []; history = []; };

  // Swipe: horizontal drag on the page area. A swipe swallows the click that may follow it.
  let start = null;
  let swallowClick = false;
  function down(e) { start = { x: e.clientX, y: e.clientY }; }
  function up(e) {
    if (!start || detail) return (start = null);
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    start = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      swallowClick = true;
      setTimeout(() => (swallowClick = false), 400);
      go(dx < 0 ? 1 : -1);
    }
  }
  function guardClick(e) { if (swallowClick) { e.stopPropagation(); e.preventDefault(); } }

  onMount(() => {
    refresh().then(schedule);
    const poll = setInterval(refresh, POLL_MS);
    const tick = setInterval(() => (now = Date.now()), 1000);
    const onKey = (e) => {
      if (e.key === 'Escape' && detail) return closeDetail();
      if (e.key === 'Escape' && bulletin) return (bulletin = false);
      if (detail && e.key === 'ArrowRight') return stepDetail(1);
      if (detail && e.key === 'ArrowLeft') return stepDetail(-1);
      if (detail) return;
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'p') toggle();
    };
    window.addEventListener('keydown', onKey);
    return () => { clearInterval(poll); clearInterval(tick); clearTimeout(timer); window.removeEventListener('keydown', onKey); };
  });

  function interleave(...lists) {
    const out = [];
    for (let i = 0; i < Math.max(...lists.map((l) => l.length)); i++) for (const l of lists) if (l[i]) out.push(l[i]);
    return out;
  }
  const tickerItems = $derived(interleave(
    arr(data?.ransomware?.recent).slice(0, 12).map((v) => ({ kind: `Ransomware · ${v.group}`, tone: 'red', text: `${v.victim}${v.country ? ` (${country(v.country)})` : ''}` })),
    arr(data?.kev?.recent).slice(0, 8).map((v) => ({ kind: 'KEV', tone: 'amber', text: `${v.cve} · ${productName(v.vendor, v.product)}` })),
    arr(data?.advisories?.items).slice(0, 8).map((a) => ({ kind: a.source, tone: '', text: a.title })),
  ));
</script>

<div class="stage" use:fit>
  <header class="bar">
    <div class="brand">
      <span class="mark"></span>
      <div>
        <div class="name">Åpent trusselbilde</div>
        <div class="stamp">App v{APP_VERSION} · created 4.12.26 12:34 - published 4.12.26 13:01 - updated {stampDate(APP_UPDATED)}</div>
      </div>
    </div>

    <nav class="toc" aria-label="Sider">
      {#each SLIDES as s, i (s.id)}
        <button class="entry" class:on={i === target} onclick={() => show(i)} aria-current={i === target ? 'page' : undefined}>
          <span class="n">{String(i + 1).padStart(2, '0')}</span>
          <span class="l caps">{s.label}</span>
          <span class="track">
            {#if i === target}
              {#key cycle}<span class="progress" class:paused={paused || !!detail}></span>{/key}
            {/if}
          </span>
        </button>
      {/each}
    </nav>

    <div class="controls">
      <button class="ctl" onclick={() => go(-1)} aria-label="Forrige side">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 L8 12 L15 19" /></svg>
      </button>
      <button class="ctl main" class:is-paused={paused} onclick={toggle} aria-label={paused ? 'Spill av' : 'Pause'}>
        {#if paused}
          <svg viewBox="0 0 24 24" aria-hidden="true"><path class="solid" d="M8 5 L19 12 L8 19 Z" /></svg>
        {:else}
          <svg viewBox="0 0 24 24" aria-hidden="true"><path class="solid" d="M7 5 H10 V19 H7 Z M14 5 H17 V19 H14 Z" /></svg>
        {/if}
      </button>
      <button class="ctl" onclick={() => go(1)} aria-label="Neste side">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5 L16 12 L9 19" /></svg>
      </button>
      <span class="state caps">{paused ? 'Pauset' : 'Spiller'}</span>
    </div>

    <div class="time">
      {#if showBulletinIcon && data}
        <button class="news" onclick={() => { pause(); bulletin = true; }} aria-label="Helgebulletin">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h13v14H6a2 2 0 0 1-2-2V5z" /><path d="M17 9h3v8a2 2 0 0 1-2 2h-1" /><path d="M7 8h7M7 11h7M7 14h4" /></svg>
          <span class="badge" aria-hidden="true"></span>
          <span class="caps">Helgen</span>
        </button>
      {/if}
      <div class="clockwrap">
      <div class="clock">{clock}</div>
      <div class="meta">
        <span class="today">{today}</span>
        {#if data}
          <span class="data"><span class="dot" class:warn={!!error}></span>Data {ago(data.generatedAt, now)}</span>
        {/if}
      </div>
      </div>
    </div>
  </header>

  <main class="content" onpointerdown={down} onpointerup={up} onpointercancel={() => (start = null)} onclickcapture={guardClick}>
    {#if data}
      {#key index}
        <div class="page" in:slideIn={{ dir }} out:slideOut={{ dir }}>
          <Current {data} {fresh} {now} {st} {intent} />
        </div>
      {/key}
    {:else}
      <div class="loading" transition:fade>{error || 'Laster data …'}</div>
    {/if}
    {#if toast}<div class="toast caps" transition:fade={{ duration: 400 }}>Nye data</div>{/if}
  </main>
  {#if kb.open}<VKeyboard />{/if}
  {#if bulletin && data}<Bulletin {data} onopen={openDetail} onclose={() => (bulletin = false)} />{/if}
  {#if detail}<Modal {detail} {pos} count={siblings.length} dir={detailDir} onstep={stepDetail} onclose={closeDetail} onitem={openListItem} canBack={history.length > 0} onback={back} />{/if}

  <Ticker items={tickerItems} />
</div>

<style>
  .stage {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 1920px;
    height: 1080px;
    transform-origin: 50% 50%;
    background: var(--bg);
    display: grid;
    grid-template-rows: 112px minmax(0, 1fr) 64px;
    grid-template-columns: minmax(0, 1fr);
    overflow: hidden;
  }

  .bar {
    display: grid;
    grid-template-columns: 360px 1fr auto auto;
    column-gap: 36px;
    align-items: center;
    padding: 0 64px;
    border-bottom: 1px solid var(--rule);
  }
  .brand { display: flex; align-items: flex-start; gap: 16px; }
  .brand .mark { margin-top: 10px; }
  .mark { width: 14px; height: 14px; background: var(--signal); }
  .name { font-size: 26px; font-weight: 650; letter-spacing: -0.02em; line-height: 1.1; }
  .stamp { font-size: 12px; color: var(--faint); margin-top: 4px; font-variant-numeric: tabular-nums; }

  .toc { display: grid; grid-template-columns: repeat(5, 1fr); gap: 18px; align-self: stretch; align-items: end; }
  .entry { all: unset; cursor: pointer; padding-top: 30px; -webkit-tap-highlight-color: transparent; display: grid; grid-template-columns: auto 1fr; column-gap: 12px; align-items: baseline; color: var(--faint); transition: color 0.6s; }
  .entry .n { font-size: 20px; font-weight: 300; font-stretch: 115%; }
  .entry .l { font-size: 13px; white-space: nowrap; }
  .entry.on { color: var(--paper); }
  .entry.on .n { color: var(--signal); }
  .track { grid-column: 1 / -1; height: 3px; margin-top: 16px; background: var(--rule-soft); position: relative; overflow: hidden; }
  .progress { position: absolute; inset: 0; background: var(--paper); transform-origin: 0 50%; animation: progress 16s linear forwards; }
  .progress.paused { animation-play-state: paused; }
  @keyframes progress { from { transform: scaleX(0); } to { transform: scaleX(1); } }

  .controls { display: flex; align-items: center; gap: 8px; }
  .ctl {
    width: 60px;
    height: 60px;
    display: grid;
    place-items: center;
    border: 1px solid var(--rule);
    background: var(--bg);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: background 0.15s, border-color 0.15s;
  }
  .ctl:active { background: var(--rule-soft); }
  .ctl svg { width: 26px; height: 26px; fill: none; stroke: var(--paper); stroke-width: 2; }
  .ctl .solid { fill: var(--paper); stroke: none; }
  .ctl.main { width: 72px; height: 72px; border-color: var(--paper); }
  .ctl.main.is-paused { background: var(--signal); border-color: var(--signal); }
  .ctl.main.is-paused .solid { fill: var(--bg); }
  .state { font-size: 12px; color: var(--muted); width: 70px; margin-left: 8px; }
  .content { touch-action: none; user-select: none; -webkit-user-select: none; }

  .time { justify-self: end; text-align: right; display: flex; align-items: center; gap: 22px; }
  .news {
    all: unset;
    position: relative;
    display: grid;
    justify-items: center;
    gap: 4px;
    padding: 8px 10px;
    border: 1px solid var(--rule);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .news:active { background: var(--rule-soft); }
  .news svg { width: 30px; height: 30px; fill: none; stroke: var(--paper); stroke-width: 1.7; stroke-linejoin: round; }
  .news .caps { font-size: 10px; color: var(--paper-2); }
  .badge { position: absolute; top: 5px; right: 6px; width: 9px; height: 9px; border-radius: 50%; background: var(--signal); }
  .clock { font-size: 46px; font-weight: 300; font-stretch: 112%; line-height: 1; letter-spacing: -0.02em; font-variant-numeric: lining-nums tabular-nums; }
  .meta { white-space: nowrap; margin-top: 6px; font-size: 15px; color: var(--muted); display: flex; gap: 16px; justify-content: flex-end; }
  .today { }
  .data { display: inline-flex; align-items: center; gap: 8px; }
  .dot { width: 7px; height: 7px; border-radius: 50%; background: var(--sage); }
  .dot.warn { background: var(--ochre); }

  .content { position: relative; overflow: hidden; }
  .page { position: absolute; inset: 0; padding: 48px 64px 40px; }

  .loading { position: absolute; inset: 0; display: grid; place-items: center; font-size: 32px; color: var(--muted); }
  .toast {
    position: absolute;
    right: 64px;
    top: 28px;
    z-index: 6;
    font-size: 13px;
    color: var(--bg);
    background: var(--paper);
    padding: 8px 14px;
  }
</style>
