<script>
  import Column from './Column.svelte';
  import StackColumn from './StackColumn.svelte';
  import { uniqBy, n, fmt, shortDate } from './util.js';

  // series: [{ date, count, overlay? }]
  let { series = [], width = 1000, height = 380, fontSize = 15, delay = 0, values = false, highlightLast = false, average = false, tone = '', labelOf = null } = $props();

  const PAD_L = 48, PAD_B = 34, PAD_T = 28;
  const rows = $derived(uniqBy(series, (r) => r.date));
  const max = $derived(niceMax(Math.max(1, ...rows.map((r) => n(r.count)))));
  const base = $derived(height - PAD_B);
  const scale = $derived((base - PAD_T) / max);
  const PAD_R = $derived(average ? fontSize * 7.5 : 0);
  const step = $derived(rows.length ? (width - PAD_L - PAD_R) / rows.length : 0);
  const bw = $derived(Math.max(2, step * 0.66));
  const ticks = $derived([0, max / 2, max]);
  const avg = $derived(rows.reduce((s, r) => s + n(r.count), 0) / Math.max(1, rows.length));
  const labelEvery = $derived(step ? Math.max(1, Math.ceil((fontSize * 5.5) / step)) : 1);

  function niceMax(v) {
    const mag = 10 ** Math.floor(Math.log10(v));
    const f = v / mag;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * mag;
  }
</script>

<svg viewBox="0 0 {width} {height}" class="chart" aria-hidden="true">
  {#each ticks as t, i (i)}
    <line class="grid" x1={PAD_L} x2={width} y1={base - t * scale} y2={base - t * scale} />
    <text class="tick" x={PAD_L - 12} y={base - t * scale + fontSize * 0.35} text-anchor="end" font-size={fontSize}>{fmt(t)}</text>
  {/each}
  {#each rows as r, i (r.date)}
    {#if r.segments}
      <StackColumn x={PAD_L + i * step + (step - bw) / 2} width={bw} {base} {scale} segments={r.segments} delay={delay + i * 28} {fontSize} {values} />
    {:else}
    <Column
      x={PAD_L + i * step + (step - bw) / 2}
      width={bw}
      {base}
      {scale}
      value={n(r.count)}
      overlay={n(r.overlay)}
      delay={delay + i * 28}
      label={values ? fmt(r.count) : ''}
      {fontSize}
      hot={highlightLast && i === rows.length - 1}
      {tone}
    />
    {/if}
    {#if (rows.length - 1 - i) % labelEvery === 0}
      <text class="xl" x={PAD_L + i * step + step / 2} y={height - 8} text-anchor="middle" font-size={fontSize}>{labelOf ? labelOf(r.date) : shortDate(r.date)}</text>
    {/if}
  {/each}
  {#if average && rows.length}
    <line class="avg" x1={PAD_L} x2={width - PAD_R + 12} y1={base - avg * scale} y2={base - avg * scale} />
    <text class="avgl" x={width - PAD_R + 22} y={base - avg * scale - 4} font-size={fontSize * 1.1}>snitt</text>
    <text class="avgl" x={width - PAD_R + 22} y={base - avg * scale + fontSize * 1.2} font-size={fontSize * 1.1}>{fmt(avg)} per dag</text>
  {/if}
</svg>

<style>
  .chart { width: 100%; height: 100%; display: block; overflow: visible; }
  .grid { stroke: var(--rule-soft); stroke-width: 1; shape-rendering: crispEdges; }
  .tick, .xl { fill: var(--muted); font-variant-numeric: tabular-nums; }
  .avg { stroke: var(--signal); stroke-width: 1.5; stroke-dasharray: 6 6; }
  .avgl { fill: var(--signal); }
</style>
