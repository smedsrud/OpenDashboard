<script>
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import { n, fmt } from './util.js';

  let { counts = {} } = $props();
  const KEYS = [
    ['CRITICAL', 'Kritisk', 'sev-c'],
    ['HIGH', 'Høy', 'sev-h'],
    ['MEDIUM', 'Middels', 'sev-m'],
    ['LOW', 'Lav', 'sev-l'],
    ['UNSCORED', 'Ikke vurdert', 'sev-u'],
  ];
  const total = $derived(Math.max(1, KEYS.reduce((s, [k]) => s + n(counts?.[k]), 0)));
  const widths = new Tween(KEYS.map(() => 0), { duration: 900, easing: cubicOut });
  $effect(() => { widths.target = KEYS.map(([k]) => (n(counts?.[k]) / total) * 100); });
  const offsets = $derived(widths.current.map((_, i) => widths.current.slice(0, i).reduce((a, b) => a + b, 0)));
</script>

<svg class="stack" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
  {#each KEYS as [k, , cls], i (k)}
    <rect class={cls} x={offsets[i]} y="0" width={Math.max(0, widths.current[i] - 0.3)} height="10" />
  {/each}
</svg>
<ul class="legend">
  {#each KEYS as [k, label, cls] (k)}
    <li><span class="sw {cls}"></span>{label}<b>{fmt(counts?.[k])}</b></li>
  {/each}
</ul>

<style>
  .stack { width: 100%; height: 10px; display: block; border-radius: 2px; overflow: hidden; }
  .legend { list-style: none; padding: 0; margin: 10px 0 0; display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 12px; color: var(--muted); }
  .legend b { color: var(--ink); font-weight: 600; margin-left: 5px; font-variant-numeric: tabular-nums; }
  .sw { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 6px; vertical-align: 0; }
  .sev-c { fill: var(--red); background: var(--red); }
  .sev-h { fill: var(--amber); background: var(--amber); }
  .sev-m { fill: var(--accent-mid); background: var(--accent-mid); }
  .sev-l { fill: var(--slate-light); background: var(--slate-light); }
  .sev-u { fill: var(--track); background: var(--track); }
</style>
