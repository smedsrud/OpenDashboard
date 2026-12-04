<script>
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import { fmt } from './util.js';

  let { label, value = 0, sub = '', tone = 'default', unavailable = false } = $props();

  const shown = new Tween(0, { duration: 1100, easing: cubicOut });
  let pulse = $state(false);
  let first = true;

  $effect(() => {
    const v = Number.isFinite(value) ? value : 0;
    if (!first && v !== shown.target) {
      pulse = false;
      requestAnimationFrame(() => (pulse = true));
    }
    first = false;
    shown.target = v;
  });
</script>

<div class="kpi {tone}" class:pulse>
  <div class="label">{label}</div>
  <div class="value">{unavailable ? '–' : fmt(shown.current)}</div>
  {#if sub}<div class="sub">{sub}</div>{/if}
</div>

<style>
  .kpi {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    padding: 16px 18px 15px;
    position: relative;
    overflow: hidden;
  }
  .kpi::before {
    content: '';
    position: absolute;
    inset: 0 auto 0 0;
    width: 3px;
    background: var(--accent);
  }
  .kpi.alert::before { background: var(--red); }
  .kpi.muted::before { background: var(--line-strong); }
  .label { font-size: 12px; color: var(--muted); font-weight: 500; }
  .value {
    font-size: 32px;
    font-weight: 600;
    letter-spacing: -0.02em;
    margin-top: 6px;
    line-height: 1.1;
    color: var(--ink);
  }
  .sub { font-size: 12px; color: var(--muted); margin-top: 6px; }
  .pulse { animation: pulse 1.6s ease-out; }
  @keyframes pulse {
    0% { box-shadow: 0 0 0 0 var(--accent-ring); }
    100% { box-shadow: 0 0 0 10px transparent; }
  }
</style>
