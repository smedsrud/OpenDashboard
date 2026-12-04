<script>
  // A list with its own search field on top and a scrollable area below.
  import ListSearch from './ListSearch.svelte';
  import Scroll from './Scroll.svelte';
  let { q = $bindable(''), placeholder = 'Søk i listen', hint = '', children } = $props();
</script>

<div class="pane">
  <ListSearch bind:value={q} {placeholder} {hint} />
  <div class="area"><Scroll>{@render children?.()}</Scroll></div>
</div>

<style>
  .pane { position: absolute; inset: 0; display: flex; flex-direction: column; }
  .area { flex: 1; min-height: 0; position: relative; }
</style>
