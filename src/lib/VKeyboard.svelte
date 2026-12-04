<script>
  // Floating on-screen keyboard (Norwegian layout). Drag it by the top bar to any spot.
  // Keys use pointerdown + preventDefault so the search field keeps focus.
  import { fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { kb } from './keyboard.svelte.js';

  const ROWS = [
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-'],
    ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', 'å'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ø', 'æ'],
    ['z', 'x', 'c', 'v', 'b', 'n', 'm', '.', '/', ':', '_'],
  ];
  let upper = $state(false);

  // Position in stage pixels (the stage is 1920×1080 and scaled to the screen).
  let x = $state(560);
  let y = $state(600);
  let el;
  let drag = null;

  function stageScale() {
    const r = el?.offsetParent?.getBoundingClientRect();
    return r ? r.width / 1920 : 1;
  }
  function dragStart(e) {
    e.preventDefault();
    drag = { px: e.clientX, py: e.clientY, x, y, s: stageScale() };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function dragMove(e) {
    if (!drag) return;
    const w = el?.offsetWidth ?? 800, h = el?.offsetHeight ?? 400;
    x = Math.max(0, Math.min(1920 - w, drag.x + (e.clientX - drag.px) / drag.s));
    y = Math.max(0, Math.min(1080 - h, drag.y + (e.clientY - drag.py) / drag.s));
  }
  function dragEnd() { drag = null; }

  // Position via the CSSOM (allowed by the strict CSP), not a style attribute.
  $effect(() => { if (el) { el.style.left = `${x}px`; el.style.top = `${y}px`; } });

  function press(e, fn) {
    e.preventDefault();
    e.stopPropagation();
    fn();
  }
  const type = (k) => kb.target?.insert(upper ? k.toUpperCase() : k);
</script>

<div class="kb" bind:this={el} transition:fly={{ y: 40, duration: 250, easing: cubicOut }} role="group" aria-label="Skjermtastatur">
  <div class="handle" onpointerdown={dragStart} onpointermove={dragMove} onpointerup={dragEnd} onpointercancel={dragEnd} role="presentation">
    <span class="grip" aria-hidden="true"></span>
    <span class="caps">Tastatur · dra for å flytte</span>
    <button class="x" onpointerdown={(e) => press(e, () => (kb.open = false))} aria-label="Lukk tastatur">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6 L18 18 M18 6 L6 18" /></svg>
    </button>
  </div>
  <div class="keys">
    {#each ROWS as row, r (r)}
      <div class="row">
        {#each row as k (k)}
          <button class="key" onpointerdown={(e) => press(e, () => type(k))}>{upper ? k.toUpperCase() : k}</button>
        {/each}
      </div>
    {/each}
    <div class="row">
      <button class="key wide" class:on={upper} onpointerdown={(e) => press(e, () => (upper = !upper))} aria-pressed={upper}>⇧</button>
      <button class="key space" onpointerdown={(e) => press(e, () => kb.target?.insert(' '))}>mellomrom</button>
      <button class="key wide" onpointerdown={(e) => press(e, () => kb.target?.backspace())} aria-label="Slett">⌫</button>
      <button class="key wide" onpointerdown={(e) => press(e, () => kb.target?.clear())}>Tøm</button>
    </div>
  </div>
</div>

<style>
  .kb {
    position: absolute;
    z-index: 30;
    width: 860px;
    background: var(--bg);
    border: 1px solid var(--paper);
    box-shadow: 0 24px 60px rgba(21, 19, 15, 0.22);
    user-select: none;
    -webkit-user-select: none;
    touch-action: none;
  }
  .handle {
    display: flex;
    align-items: center;
    gap: 14px;
    height: 52px;
    padding: 0 6px 0 18px;
    background: var(--paper);
    color: var(--bg);
    cursor: grab;
    font-size: 13px;
  }
  .handle:active { cursor: grabbing; }
  .grip { width: 28px; height: 10px; border-top: 2px solid var(--faint); border-bottom: 2px solid var(--faint); }
  .handle .caps { flex: 1; }
  .x { all: unset; width: 44px; height: 44px; display: grid; place-items: center; cursor: pointer; }
  .x svg { width: 22px; height: 22px; stroke: var(--bg); stroke-width: 2; fill: none; }
  .keys { padding: 12px; display: grid; gap: 8px; }
  .row { display: flex; gap: 8px; }
  .key {
    all: unset;
    box-sizing: border-box;
    flex: 1;
    height: 64px;
    display: grid;
    place-items: center;
    border: 1px solid var(--rule);
    font-size: 24px;
    color: var(--paper);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .key:active { background: var(--paper); color: var(--bg); }
  .key.wide { flex: 1.5; font-size: 20px; }
  .key.space { flex: 5; font-size: 16px; color: var(--muted); }
  .key.on { background: var(--paper); color: var(--bg); }
</style>
