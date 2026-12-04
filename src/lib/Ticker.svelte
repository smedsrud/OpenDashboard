<script>
  // News band that alternates between segments ("Siste døgn", then "Norden", then again).
  // Each segment scrolls through once; the label on the left changes with it. Items open
  // their detail popup. Scrolling pauses while hovered, touched or while a popup is open.
  import { fade } from 'svelte/transition';

  let { segments = [], hold = false, onopen } = $props();

  const SPEED = 110; // px per second (stage pixels)
  const active = $derived(segments.filter((s) => s.items.length));
  let index = $state(0);
  let cycle = $state(0); // bumps after each pass, so a single segment also restarts
  let viewport = $state();
  let track = $state();
  let anim = null;
  let hovering = false;
  let touchTimer;

  const seg = $derived(active.length ? active[index % active.length] : null);

  function play() {
    anim?.cancel();
    if (!track || !viewport || !seg) return;
    const from = viewport.offsetWidth;
    const to = -track.scrollWidth;
    anim = track.animate([{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }], {
      duration: ((from - to) / SPEED) * 1000,
      easing: 'linear',
      fill: 'forwards',
    });
    anim.onfinish = () => { index = (index + 1) % Math.max(1, active.length); cycle += 1; };
    if (hold || hovering) anim.pause();
  }

  // Restart when the segment changes (also when its content is replaced by new data).
  // A plain string: only changes when the segment or its items really change (the clock
  // re-renders the band every second, which must not restart the scroll).
  const sig = $derived(seg ? `${seg.label}|${seg.items.map((i) => i.key).join(',')}` : '');
  $effect(() => {
    sig; cycle;
    queueMicrotask(play);
    return () => anim?.cancel();
  });
  $effect(() => { if (hold) anim?.pause(); else if (!hovering) anim?.play(); });

  function stop() { hovering = true; clearTimeout(touchTimer); anim?.pause(); }
  function go() { hovering = false; if (!hold) anim?.play(); }
  function touchEnd() { clearTimeout(touchTimer); touchTimer = setTimeout(go, 2500); }

  const openAt = (i) => onopen?.(seg.items[i].detail(), seg.items.map((x) => x.detail), i);
</script>

{#if seg}
  <div class="ticker">
    {#key seg.label}
      <div class="label caps" in:fade={{ duration: 400 }}>{seg.label}</div>
    {/key}
    <div class="viewport" role="group" aria-label="Nyhetsbånd" bind:this={viewport}
      onpointerenter={(e) => e.pointerType === 'mouse' && stop()}
      onpointerleave={(e) => e.pointerType === 'mouse' && go()}
      onpointerdown={stop}
      onpointerup={(e) => e.pointerType !== 'mouse' && touchEnd()}>
      {#key sig}
        <div class="track" bind:this={track}>
          {#each seg.items as it, i (it.key)}
            <button class="item" onclick={() => openAt(i)}>
              <span class="kind {it.tone}">{it.kind}</span>{it.text}<span class="when">{it.when}</span>
            </button>
          {/each}
        </div>
      {/key}
    </div>
  </div>
{/if}

<style>
  .ticker { height: 64px; min-width: 0; display: flex; align-items: stretch; border-top: 1px solid var(--rule); background: var(--bg); font-size: 20px; }
  .label {
    display: flex;
    align-items: center;
    padding: 0 30px 0 64px;
    min-width: 260px;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.12em;
    color: var(--bg);
    background: var(--signal);
  }
  .viewport { flex: 1; min-width: 0; overflow: hidden; position: relative; }
  .viewport::before, .viewport::after { content: ''; position: absolute; top: 0; bottom: 0; width: 60px; z-index: 1; pointer-events: none; }
  .viewport::before { left: 0; background: linear-gradient(90deg, var(--bg), transparent); }
  .viewport::after { right: 0; background: linear-gradient(270deg, var(--bg), transparent); }
  .track { display: flex; width: max-content; height: 100%; transform: translateX(100vw); will-change: transform; }
  .item {
    all: unset;
    display: flex;
    align-items: center;
    white-space: nowrap;
    padding: 0 22px;
    color: var(--paper);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    border-right: 1px solid var(--rule-soft);
  }
  .item:hover, .item:active { background: var(--rule-soft); }
  .kind { font-size: 0.6em; font-weight: 700; font-stretch: 82%; letter-spacing: 0.1em; text-transform: uppercase; margin-right: 0.9em; color: var(--muted); }
  .kind.red { color: var(--signal); }
  .kind.amber { color: var(--ochre); }
  .when { margin-left: 0.8em; font-size: 0.75em; color: var(--muted); }
</style>
