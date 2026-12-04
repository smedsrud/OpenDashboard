<script>
  import { onMount } from 'svelte';
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';

  let { x, width, base, scale, value = 0, overlay = 0, delay = 0, label = '', fontSize = 13, hot = false, tone = '' } = $props();
  const h = new Tween(0, { duration: 1100, easing: cubicOut });
  const o = new Tween(0, { duration: 1100, easing: cubicOut });
  let ready = false;
  onMount(() => {
    const t = setTimeout(() => { ready = true; h.target = Math.max(0, value * scale); o.target = Math.max(0, overlay * scale); }, delay);
    return () => clearTimeout(t);
  });
  $effect(() => {
    const hv = Math.max(0, value * scale), ov = Math.max(0, overlay * scale);
    if (ready) { h.target = hv; o.target = ov; }
  });
</script>

<rect class="main {tone}" class:hot {x} y={base - h.current} {width} height={h.current} />
{#if overlay > 0}
  <rect class="over" {x} y={base - o.current} {width} height={o.current} />
{/if}
{#if label && h.current > 0}
  <text class="vl" x={x + width / 2} y={base - h.current - 8} text-anchor="middle" font-size={fontSize}>{label}</text>
{/if}

<style>
  .main { fill: var(--bar-dim); }
  .over { fill: var(--signal); }
  .main.hot { fill: var(--paper); }
  .main.sev-c { fill: var(--signal); }
  .main.sev-h { fill: var(--ochre); }
  .main.sev-m { fill: var(--bar); }
  .main.sev-l { fill: var(--bar-dim); }
  .main.sev-u { fill: var(--muted); }
  .main { transition: fill 0.4s; }
  .vl { fill: var(--paper); font-variant-numeric: lining-nums tabular-nums; }
</style>
