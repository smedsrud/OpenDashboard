<script>
  import { onMount } from 'svelte';
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import { rise, lineUp } from './motion.js';
  import { fmt } from './util.js';

  let { label, value = 0, sub = '', tone = '', delay = 0, unavailable = false, size = 'l', onclick = null } = $props();

  const shown = new Tween(0, { duration: 1800, easing: cubicOut });
  let ready = false;
  onMount(() => { const t = setTimeout(() => { ready = true; shown.target = value; }, delay + 150); return () => clearTimeout(t); });
  $effect(() => { const v = Number.isFinite(value) ? value : 0; if (ready) shown.target = v; });
</script>

<svelte:element this={onclick ? 'button' : 'div'} class="fig {tone} {size}" class:tap={!!onclick} {onclick} role={onclick ? undefined : 'group'}>
  <div class="label caps" in:rise|global={{ delay, y: 8 }}>{label}</div>
  <div class="mask"><div class="value" in:lineUp|global={{ delay: delay + 80 }}>{unavailable ? '—' : fmt(shown.current)}</div></div>
  {#if sub}<div class="sub" in:rise|global={{ delay: delay + 250, y: 8 }}>{sub}</div>{/if}
  {#if onclick}<span class="go" aria-hidden="true">→</span>{/if}
</svelte:element>

<style>
  .fig { padding: 0 34px 0 0; min-width: 0; position: relative; display: block; text-align: left; }
  .fig.tap { all: unset; box-sizing: border-box; display: block; position: relative; padding: 0 34px 0 0; min-width: 0; cursor: pointer; -webkit-tap-highlight-color: transparent; }
  .fig.tap:active { background: var(--rule-soft); }
  .go { position: absolute; right: 30px; bottom: 2px; font-size: 26px; color: var(--faint); transition: transform 0.2s, color 0.2s; }
  .fig.tap:hover .go { color: var(--signal); transform: translateX(4px); }
  .label { font-size: 14px; color: var(--muted); }
  .mask { overflow: hidden; margin-top: 10px; }
  .value {
   
    font-size: 140px;
    font-weight: 300;
    font-stretch: 112%;
    line-height: 0.95;
    letter-spacing: -0.04em;
    font-variant-numeric: lining-nums tabular-nums;
  }
  .m .value { font-size: 100px; }
  .signal .value { color: var(--signal); }
  .sub { margin-top: 14px; font-size: 20px; color: var(--paper-2); }
</style>
