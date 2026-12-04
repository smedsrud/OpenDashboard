<script>
  import { onMount } from 'svelte';
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import { rise, lineUp } from './motion.js';
  import { fmt } from './util.js';

  let { label, value = 0, sub = '', tone = '', delay = 0, unavailable = false, size = 'l' } = $props();

  const shown = new Tween(0, { duration: 1800, easing: cubicOut });
  let ready = false;
  onMount(() => { const t = setTimeout(() => { ready = true; shown.target = value; }, delay + 150); return () => clearTimeout(t); });
  $effect(() => { const v = Number.isFinite(value) ? value : 0; if (ready) shown.target = v; });
</script>

<div class="fig {tone} {size}">
  <div class="label caps" in:rise|global={{ delay, y: 8 }}>{label}</div>
  <div class="mask"><div class="value" in:lineUp|global={{ delay: delay + 80 }}>{unavailable ? '—' : fmt(shown.current)}</div></div>
  {#if sub}<div class="sub" in:rise|global={{ delay: delay + 250, y: 8 }}>{sub}</div>{/if}
</div>

<style>
  .fig { padding: 0 34px 0 0; min-width: 0; }
  .label { font-size: 14px; color: var(--muted); }
  .mask { overflow: hidden; margin-top: 10px; }
  .value {
    font-family: var(--serif);
    font-optical-sizing: auto;
    font-size: 148px;
    font-weight: 380;
    line-height: 0.95;
    letter-spacing: -0.03em;
    font-variant-numeric: lining-nums tabular-nums;
  }
  .m .value { font-size: 104px; }
  .signal .value { color: var(--signal); }
  .sub { margin-top: 14px; font-family: var(--serif); font-style: italic; font-size: 22px; color: var(--paper-2); }
</style>
