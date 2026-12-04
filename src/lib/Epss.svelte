<script>
  import HBar from './HBar.svelte';
  import { pct } from './util.js';
  let { value = null } = $props();
  const has = $derived(typeof value === 'number');
  const tone = $derived(!has ? 'slate' : value >= 0.1 ? 'red' : value >= 0.01 ? 'amber' : 'slate');
</script>

<div class="epss" title="Sannsynlighet for utnyttelse de neste 30 dagene (FIRST EPSS)">
  <span class="v">{has ? pct(value) : '–'}</span>
  {#if has}<HBar ratio={Math.sqrt(value)} {tone} />{/if}
</div>

<style>
  .epss { display: grid; gap: 4px; min-width: 64px; }
  .v { font-variant-numeric: tabular-nums; font-size: 12.5px; }
</style>
