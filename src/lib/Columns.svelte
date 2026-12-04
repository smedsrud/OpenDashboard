<script>
  import Column from './Column.svelte';
  import { uniqBy, n, fmt, shortDate } from './util.js';

  // series: [{ date, count, overlay? }]
  let { series = [], overlayLabel = '', valueLabel = 'antall', height = 170, width = 640 } = $props();

  const W = $derived(width);
  const PAD_L = 34, PAD_B = 22, PAD_T = 8;
  const rows = $derived(uniqBy(series, (r) => r.date));
  const max = $derived(niceMax(Math.max(1, ...rows.map((r) => n(r.count)))));
  const base = $derived(height - PAD_B);
  const scale = $derived((base - PAD_T) / max);
  const step = $derived(rows.length ? (W - PAD_L) / rows.length : 0);
  const bw = $derived(Math.max(2, step * 0.68));
  const ticks = $derived([0, max / 2, max]);
  const labelEvery = $derived(step ? Math.max(1, Math.ceil(80 / step)) : 1);

  function niceMax(v) {
    const mag = 10 ** Math.floor(Math.log10(v));
    const f = v / mag;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * mag;
  }
</script>

<svg viewBox="0 0 {W} {height}" class="chart" role="img" aria-label="Søylediagram">
  {#each ticks as t, i (i)}
    <line class="grid" x1={PAD_L} x2={W} y1={base - t * scale} y2={base - t * scale} />
    <text class="tick" x={PAD_L - 8} y={base - t * scale + 4} text-anchor="end">{fmt(t)}</text>
  {/each}
  {#each rows as r, i (r.date)}
    <Column
      x={PAD_L + i * step + (step - bw) / 2}
      width={bw}
      {base}
      {scale}
      value={n(r.count)}
      overlay={n(r.overlay)}
      delay={i * 12}
      title={`${shortDate(r.date)}: ${fmt(r.count)} ${valueLabel}${overlayLabel ? `, ${fmt(r.overlay)} ${overlayLabel}` : ''}`}
    />
    {#if (rows.length - 1 - i) % labelEvery === 0}
      <text class="xl" x={PAD_L + i * step + step / 2} y={height - 5} text-anchor="middle">{shortDate(r.date)}</text>
    {/if}
  {/each}
</svg>

<style>
  .chart { width: 100%; height: auto; display: block; overflow: visible; }
  .grid { stroke: var(--line); stroke-width: 1; shape-rendering: crispEdges; }
  .tick, .xl { fill: var(--muted); font-size: 11px; font-variant-numeric: tabular-nums; }
</style>
