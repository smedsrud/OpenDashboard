<script>
  import { onMount } from 'svelte';
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';

  let { ratio = 0, tone = 'accent', delay = 0, thick = false } = $props();
  const w = new Tween(0, { duration: 1100, easing: cubicOut });
  let ready = false;
  onMount(() => { const t = setTimeout(() => { ready = true; w.target = clamp(ratio); }, delay); return () => clearTimeout(t); });
  $effect(() => { const r = clamp(ratio); if (ready) w.target = r; });
  function clamp(r) { return Math.max(0, Math.min(1, Number.isFinite(r) ? r : 0)) * 100; }
</script>

<svg class="hbar {tone}" class:thick viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">
  <rect class="track" x="0" y="3.5" width="100" height="1" />
  <rect class="fill" x="0" y="0" width={w.current} height="8" />
</svg>

<style>
  .hbar { width: 100%; height: 0.38em; display: block; }
  .hbar.thick { height: 0.6em; }
  .track { fill: var(--rule-soft); }
  .fill { fill: var(--bar); }
  .red .fill, .signal .fill { fill: var(--signal); }
  .amber .fill { fill: var(--ochre); }
  .slate .fill { fill: var(--bar-dim); }
</style>
