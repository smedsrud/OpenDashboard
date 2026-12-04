<script>
  import { onMount } from 'svelte';
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import { n, fmt } from './util.js';

  let { counts = {}, delay = 0 } = $props();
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
</script>

<svg class="stack" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
  {#each KEYS as [k, , cls], i (k)}
    <rect class={cls} x={offsets[i]} y="0" width={Math.max(0, widths.current[i] - 0.25)} height="10" />
  {/each}
</svg>
<ul class="legend">
  {#each KEYS as [k, label, cls] (k)}
    <li><span class="sw {cls}"></span>{label}<b>{fmt(counts?.[k])}</b></li>
  {/each}
</ul>

<style>
  .stack { width: 100%; height: 0.9em; display: block; }
  .legend { list-style: none; padding: 0; margin: 0.7em 0 0; display: flex; flex-wrap: wrap; gap: 0.4em 1.4em; font-size: 0.85em; color: var(--muted); }
  .legend b { color: var(--paper); font-family: var(--serif); font-size: 1.15em; font-weight: 500; margin-left: 0.4em; font-variant-numeric: tabular-nums; }
  .sw { display: inline-block; width: 0.6em; height: 0.6em; margin-right: 0.45em; }
  .sev-c { fill: var(--signal); background: var(--signal); }
  .sev-h { fill: var(--ochre); background: var(--ochre); }
  .sev-m { fill: var(--bar); background: var(--bar); }
  .sev-l { fill: var(--bar-dim); background: var(--bar-dim); }
  .sev-u { fill: var(--rule); background: var(--rule); }
</style>
