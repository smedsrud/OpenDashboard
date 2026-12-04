<script>
  import HBar from './HBar.svelte';
  import { pct } from './util.js';
  let { value = null, delay = 0 } = $props();
  const has = $derived(typeof value === 'number');
  const tone = $derived(!has ? 'slate' : value >= 0.1 ? 'red' : value >= 0.01 ? 'amber' : 'slate');
</script>

<div class="epss">
  <span class="v {tone}">{has ? pct(value) : '–'}</span>
  {#if has}<HBar ratio={Math.sqrt(value)} {tone} {delay} />{/if}
</div>

<style>
  .epss { display: grid; gap: 0.3em; }
  .v { font-variant-numeric: tabular-nums; font-weight: 600; }
  .v { font-family: var(--serif); font-size: 1.1em; font-weight: 500; }
  .v.red { color: var(--signal); }
  .v.amber { color: var(--ochre); }
  .v.slate { color: var(--muted); }
</style>
