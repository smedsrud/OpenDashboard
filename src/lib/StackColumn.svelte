<script>
  // A stacked column. segments always has the same length/order, so the tween can
  // animate segments in and out when a filter changes (hidden segments go to 0).
  import { onMount } from 'svelte';
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import { fmt } from './util.js';

  let { x, width, base, scale, segments = [], delay = 0, fontSize = 13, values = false } = $props();
  const target = $derived(segments.map((s) => Math.max(0, (Number(s.value) || 0) * scale)));
  // svelte-ignore state_referenced_locally
  const h = new Tween(segments.map(() => 0), { duration: 900, easing: cubicOut }); // length is fixed
  let ready = false;
  onMount(() => { const t = setTimeout(() => { ready = true; h.target = target; }, delay); return () => clearTimeout(t); });
  $effect(() => { const tg = target; if (ready) h.target = tg; });

  const tops = $derived(h.current.map((_, i) => h.current.slice(0, i + 1).reduce((a, b) => a + b, 0)));
  const total = $derived(segments.reduce((s, x) => s + (Number(x.value) || 0), 0));
  const height = $derived(tops[tops.length - 1] || 0);
</script>

{#each segments as s, i (s.tone)}
  {#if h.current[i] > 0.2}
    <rect class={s.tone} {x} y={base - tops[i]} {width} height={Math.max(0, h.current[i] - (i < segments.length - 1 ? 0 : 0))} />
  {/if}
{/each}
{#if values && height > 0}
  <text class="vl" x={x + width / 2} y={base - height - 8} text-anchor="middle" font-size={fontSize}>{fmt(total)}</text>
{/if}

<style>
  rect { stroke: var(--bg); stroke-width: 1.5; }
  .sev-c { fill: var(--signal); }
  .sev-h { fill: var(--ochre); }
  .sev-m { fill: var(--paper-2); }
  .sev-l { fill: var(--bar-dim); }
  .sev-u { fill: #e3ded4; }
  .vl { fill: var(--paper); font-variant-numeric: tabular-nums; stroke: none; }
</style>
