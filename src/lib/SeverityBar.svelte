<script>
  import { onMount } from 'svelte';
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import { n, fmt } from './util.js';

  // selected: array of severity keys; empty means all. ontoggle(key | null) — null resets to all.
  let { counts = {}, delay = 0, selected = [], ontoggle = null } = $props();
  const KEYS = [
    ['CRITICAL', 'Kritisk', 'sev-c'],
    ['HIGH', 'Høy', 'sev-h'],
    ['MEDIUM', 'Middels', 'sev-m'],
    ['LOW', 'Lav', 'sev-l'],
    ['UNSCORED', 'Ikke vurdert', 'sev-u'],
  ];
  const total = $derived(Math.max(1, KEYS.reduce((s, [k]) => s + n(counts?.[k]), 0)));
  const target = $derived(KEYS.map(([k]) => (n(counts?.[k]) / total) * 100));
  const widths = new Tween(KEYS.map(() => 0), { duration: 1300, easing: cubicOut });
  let ready = false;
  onMount(() => { const t = setTimeout(() => { ready = true; widths.target = target; }, delay); return () => clearTimeout(t); });
  $effect(() => { const tg = target; if (ready) widths.target = tg; });
  const offsets = $derived(widths.current.map((_, i) => widths.current.slice(0, i).reduce((a, b) => a + b, 0)));
  const isOn = (k) => !selected.length || selected.includes(k);
</script>

<svg class="stack" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
  {#each KEYS as [k, , cls], i (k)}
    <rect class={cls} class:dim={!isOn(k)} x={offsets[i]} y="0" width={Math.max(0, widths.current[i] - 0.25)} height="10" />
  {/each}
</svg>
<div class="legend" role="group" aria-label="Filtrer på alvorlighetsgrad">
  <button class="chip all" class:on={!selected.length} onclick={() => ontoggle?.(null)} aria-pressed={!selected.length}>Alle</button>
  {#each KEYS as [k, label, cls] (k)}
    <button class="chip" class:on={selected.includes(k)} class:dim={!isOn(k)} onclick={() => ontoggle?.(k)} aria-pressed={selected.includes(k)}>
      <span class="sw {cls}"></span>{label}<b>{fmt(counts?.[k])}</b>
    </button>
  {/each}
</div>

<style>
  .stack { width: 100%; height: 0.9em; display: block; }
  .stack rect { transition: opacity 0.3s; }
  .stack rect.dim { opacity: 0.18; }
  .legend { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 0.8em; font-size: 0.82em; }
  .chip {
    all: unset;
    box-sizing: border-box;
    min-height: 52px;
    padding: 0 0.85em;
    display: inline-flex;
    align-items: center;
    border: 1px solid var(--rule);
    color: var(--paper-2);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: background 0.2s, border-color 0.2s, opacity 0.2s;
  }
  .chip:active { background: var(--rule-soft); }
  .chip.on { border-color: var(--paper); box-shadow: inset 0 0 0 1px var(--paper); color: var(--paper); }
  .chip.dim { opacity: 0.45; }
  .chip.all { font-weight: 600; }
  .chip b { color: var(--paper); font-weight: 600; margin-left: 0.45em; font-variant-numeric: tabular-nums; }
  .sw { display: inline-block; width: 0.65em; height: 0.65em; margin-right: 0.5em; }
  .sev-c { fill: var(--signal); background: var(--signal); }
  .sev-h { fill: var(--ochre); background: var(--ochre); }
  .sev-m { fill: var(--bar); background: var(--bar); }
  .sev-l { fill: var(--bar-dim); background: var(--bar-dim); }
  .sev-u { fill: var(--rule); background: var(--rule); }
</style>
