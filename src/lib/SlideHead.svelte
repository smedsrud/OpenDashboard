<script>
  import { rise, lineUp } from './motion.js';
  let { title = '', note = '' } = $props();
</script>

<header>
  <div class="text">
    <div class="mask"><h2 in:lineUp|global={{ delay: 150, duration: 1100 }}>{title}</h2></div>
    {#if note}<p in:rise|global={{ delay: 400, y: 10 }}>{note}</p>{/if}
  </div>
</header>

<style>
  header { margin-bottom: 34px; }
  .mask { overflow: hidden; padding-bottom: 6px; }
  h2 {
    margin: 0;
    font-size: 60px;
    font-weight: 600;
    line-height: 1.06;
    letter-spacing: -0.03em;
    max-width: 1500px;
  }
  p { margin: 10px 0 0; font-size: 19px; color: var(--muted); max-width: 1300px; line-height: 1.45; }
</style>
