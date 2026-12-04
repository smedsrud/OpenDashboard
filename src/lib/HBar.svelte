<script>
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';

  let { ratio = 0, tone = 'accent' } = $props();
  const w = new Tween(0, { duration: 900, easing: cubicOut });
  $effect(() => { w.target = Math.max(0, Math.min(1, ratio)) * 100; });
</script>

<svg class="hbar {tone}" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true">
  <rect class="track" x="0" y="0" width="100" height="6" rx="1" />
  <rect class="fill" x="0" y="0" width={w.current} height="6" rx="1" />
</svg>

<style>
  .hbar { width: 100%; height: 6px; display: block; }
  .track { fill: var(--track); }
  .fill { fill: var(--accent); }
  .red .fill { fill: var(--red); }
  .amber .fill { fill: var(--amber); }
  .slate .fill { fill: var(--slate); }
</style>
