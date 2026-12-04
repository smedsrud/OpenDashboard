<script>
  import { rise, lineUp } from './motion.js';
  let { number = '', kicker = '', title = '', note = '' } = $props();
</script>

<header>
  <div class="num" in:rise|global={{ delay: 900, y: 0, duration: 1200 }}>{number}</div>
  <div class="text">
    <div class="kicker caps" in:rise|global={{ delay: 1000, y: 10 }}>{kicker}</div>
    <div class="mask"><h2 in:lineUp|global={{ delay: 1050, duration: 1300 }}>{title}</h2></div>
    {#if note}<p in:rise|global={{ delay: 1300, y: 10 }}>{note}</p>{/if}
  </div>
</header>

<style>
  header { display: grid; grid-template-columns: 210px 1fr; gap: 24px; margin-bottom: 38px; align-items: start; }
  .num {
   
    font-size: 150px;
    line-height: 0.8;
    font-weight: 200;
    font-stretch: 120%;
    color: var(--signal);
    letter-spacing: -0.04em;
    font-variant-numeric: lining-nums;
  }
  .kicker { font-size: 15px; color: var(--signal); }
  .mask { overflow: hidden; padding-bottom: 6px; }
  h2 {
    margin: 10px 0 0;
   
    font-size: 60px;
    font-weight: 600;
    line-height: 1.06;
    letter-spacing: -0.03em;
    max-width: 1500px;
  }
  p { margin: 10px 0 0; font-size: 19px; color: var(--muted); max-width: 1300px; line-height: 1.45; }
</style>
