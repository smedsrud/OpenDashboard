<script>
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';

  let { x, width, base, scale, value = 0, overlay = 0, delay = 0, title = '' } = $props();
  // svelte-ignore state_referenced_locally
  const opts = { duration: 900, easing: cubicOut, delay }; // stagger is fixed per bar
  const h = new Tween(0, opts);
  const o = new Tween(0, opts);
  $effect(() => { h.target = Math.max(0, value * scale); o.target = Math.max(0, overlay * scale); });
</script>

<g class="col">
  <title>{title}</title>
  <rect class="hit" {x} y="0" {width} height={base} />
  <rect class="main" {x} y={base - h.current} {width} height={h.current} rx="1.5" />
  {#if overlay > 0}
    <rect class="over" {x} y={base - o.current} {width} height={o.current} rx="1.5" />
  {/if}
</g>

<style>
  .hit { fill: transparent; }
  .main { fill: var(--accent-mid); transition: fill 0.15s; }
  .over { fill: var(--red); }
  .col:hover .main { fill: var(--accent); }
</style>
