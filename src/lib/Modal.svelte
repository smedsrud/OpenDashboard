<script>
  // Detail popup. Swipe left/right (or use the arrows) to step through the list it was opened from.
  import { fade, fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import Scroll from './Scroll.svelte';

  let { detail, pos = 0, count = 0, dir = 1, onstep = null, onclose, onitem = null, canBack = false, onback = null } = $props();

  const hasPrev = $derived(count > 1 && pos > 0);
  const hasNext = $derived(count > 1 && pos < count - 1);

  let start = null;
  function down(e) { start = { x: e.clientX, y: e.clientY }; }
  function up(e) {
    if (!start) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    start = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      swallow = true;
      setTimeout(() => (swallow = false), 400);
      onstep?.(dx < 0 ? 1 : -1);
    }
  }
  // A swipe that starts on a link must not open it.
  let swallow = false;
  function guard(e) { if (swallow) { e.preventDefault(); e.stopPropagation(); } }
</script>

<div class="backdrop" transition:fade={{ duration: 250 }} onclick={onclose} role="presentation"></div>
<div
  class="panel"
  role="dialog"
  tabindex="-1"
  aria-modal="true"
  aria-label={detail.title}
  in:fly={{ y: 60, duration: 450, easing: cubicOut }}
  out:fly={{ y: 30, duration: 200 }}
  onpointerdown={down}
  onpointerup={up}
  onpointercancel={() => (start = null)}
  onclickcapture={guard}
>
  <div class="bar">
    {#if canBack}
      <button class="btn back" onclick={() => onback?.()} aria-label="Tilbake til listen">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 L8 12 L15 19" /></svg><span>Tilbake</span>
      </button>
    {/if}
    {#if count > 1}
      <div class="nav">
        <button class="btn" disabled={!hasPrev} onclick={() => onstep?.(-1)} aria-label="Forrige">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 L8 12 L15 19" /></svg>
        </button>
        <span class="count">{pos + 1} av {count}</span>
        <button class="btn" disabled={!hasNext} onclick={() => onstep?.(1)} aria-label="Neste">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5 L16 12 L9 19" /></svg>
        </button>
      </div>
    {:else}
      <span></span>
    {/if}
    <button class="btn close" onclick={onclose} aria-label="Lukk">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5 L19 19 M19 5 L5 19" /></svg>
    </button>
  </div>

  {#key `${pos}|${detail.title}`}
    <div class="content" in:fly={{ x: dir * 90, duration: 380, easing: cubicOut }}>
      <header>
        <h2 class:gone={detail.gone}>{detail.title}{#if detail.flag}<span class="flag caps">{detail.flag}</span>{/if}</h2>
        {#if detail.subtitle}<p class="sub">{detail.subtitle}</p>{/if}
      </header>

      <Scroll fill={false}>
        {#if detail.list}
          <div class="vlist">
            {#each detail.list as it, i (it.key)}
              <button class="vrow" class:gone={!!it.gone} onclick={() => onitem?.(i)}>
                <span class="vmain"><span class="vtitle">{it.title}</span><span class="vsub">{it.sub}</span></span>
                <span class="vaside">{it.aside}</span>
              </button>
            {:else}
              <p class="vempty">Ingen oppføringer.</p>
            {/each}
          </div>
        {:else}
        <div class="cols" class:wide={!detail.facts.length}>
          {#if detail.facts.length}
            <dl>
              {#each detail.facts as [label, value] (label)}
                <dt class="caps">{label}</dt>
                <dd>{value}</dd>
              {/each}
            </dl>
          {/if}
          <div class="text">
            {#each detail.body as [heading, text] (heading)}
              <h3 class="caps">{heading}</h3>
              {#each String(text).split(/\n{2,}/) as para, k (k)}<p>{para}</p>{/each}
            {/each}
            {#if detail.sources.length}
              <h3 class="caps">Kilde</h3>
              {#each detail.sources as l (l.href)}
                <a class="link" href={l.href} target="_blank" rel="noopener noreferrer external" referrerpolicy="no-referrer">{l.label}<span aria-hidden="true">↗</span></a>
              {/each}
            {/if}
            {#if detail.refs?.length}
              <h3 class="caps">Referanser og leverandørinformasjon</h3>
              {#each detail.refs as l (l.href)}
                <a class="link" href={l.href} target="_blank" rel="noopener noreferrer external" referrerpolicy="no-referrer">{l.label}<span aria-hidden="true">↗</span></a>
              {/each}
            {/if}
          </div>
        </div>
        {/if}
      </Scroll>
    </div>
  {/key}
</div>

<style>
  .backdrop { position: absolute; inset: 0; background: rgba(21, 19, 15, 0.35); z-index: 20; }
  .panel {
    position: absolute;
    left: 50%;
    top: 50%;
    translate: -50% -50%;
    width: 1360px;
    height: 900px;
    display: flex;
    flex-direction: column;
    background: var(--bg);
    border-top: 6px solid var(--signal);
    box-shadow: 0 30px 80px rgba(21, 19, 15, 0.25);
    z-index: 21;
    padding: 28px 56px 28px;
    font-size: 22px;
    overflow: hidden;
    touch-action: pan-y;
    user-select: none;
    -webkit-user-select: none;
  }
  .bar { flex: none; display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; }
  .nav { display: flex; align-items: center; gap: 10px; }
  .count { min-width: 110px; text-align: center; font-size: 17px; color: var(--muted); font-variant-numeric: tabular-nums; }
  .btn {
    width: 64px;
    height: 64px;
    border: 1px solid var(--rule);
    background: var(--bg);
    display: grid;
    place-items: center;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .btn:active { background: var(--rule-soft); }
  .btn:disabled { opacity: 0.3; cursor: default; }
  .btn svg { width: 28px; height: 28px; stroke: var(--paper); stroke-width: 2; fill: none; }
  .back { width: auto; padding: 0 22px 0 14px; display: flex; gap: 6px; font: inherit; font-size: 17px; color: var(--paper); margin-right: auto; }
  .back + .nav { margin-left: 24px; margin-right: auto; }
  .vlist { padding: 8px 0 24px; }
  .vrow {
    all: unset;
    box-sizing: border-box;
    width: 100%;
    display: flex;
    gap: 24px;
    align-items: baseline;
    padding: 14px 0;
    border-bottom: 1px solid var(--rule-soft);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .vrow:active { background: var(--rule-soft); }
  .vmain { flex: 1; min-width: 0; display: grid; gap: 4px; }
  .vtitle { font-weight: 600; }
  .vsub { font-size: 0.8em; color: var(--muted); }
  .vaside { font-size: 0.8em; color: var(--muted); white-space: nowrap; }
  .vaside::after { content: ' ›'; color: var(--faint); }
  .vempty { color: var(--muted); }
  .gone, .gone * { color: #d98c97 !important; font-style: italic; }
  .content { flex: 1; min-height: 0; display: flex; flex-direction: column; }
  header { flex: none; padding-bottom: 24px; border-bottom: 2px solid var(--paper); }
  .flag { font-size: 14px; letter-spacing: 0.08em; vertical-align: middle; margin-left: 18px; color: var(--bg); background: var(--signal); padding: 4px 10px; }
  h2 { margin: 0; font-size: 46px; font-weight: 600; letter-spacing: -0.03em; line-height: 1.08; }
  .sub { margin: 10px 0 0; font-size: 22px; color: var(--paper-2); }
  .cols { display: grid; grid-template-columns: 480px 1fr; gap: 56px; padding: 28px 0 24px; }
  dl { margin: 0; display: grid; grid-template-columns: 1fr; }
  dt { font-size: 13px; color: var(--muted); margin-top: 18px; }
  dt:first-child { margin-top: 0; }
  dd { margin: 4px 0 0; font-size: 21px; overflow-wrap: anywhere; }
  h3 { font-size: 13px; color: var(--muted); margin: 22px 0 6px; font-weight: 600; }
  h3:first-child { margin-top: 0; }
  .text p { margin: 0 0 0.9em; line-height: 1.6; color: var(--paper-2); }
  .text p:last-of-type { margin-bottom: 0; }
  .cols.wide { grid-template-columns: 1fr; }
  .cols.wide .text p { font-size: 23px; }
  .link {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    align-items: center;
    min-height: 52px;
    padding: 8px 0;
    border-bottom: 1px solid var(--rule-soft);
    font-size: 19px;
    color: var(--paper);
    text-decoration: none;
    overflow-wrap: anywhere;
    -webkit-tap-highlight-color: transparent;
  }
  .link span { color: var(--signal); font-size: 22px; flex: none; }
  .link:active { background: var(--rule-soft); }
  .link:hover { text-decoration: underline; text-underline-offset: 3px; }
</style>
