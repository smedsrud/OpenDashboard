<script>
  // An editorial block: a ruled heading above content. No box.
  import { rise, draw } from './motion.js';
  let { title = '', meta = '', delay = 0, state = 'ok', area = '', children } = $props();
</script>

<section class="block {area}">
  {#if title}
    <div class="rule" in:draw|global={{ delay }}></div>
    <header in:rise|global={{ delay: delay + 100, y: 10 }}>
      <h3 class="caps">{title}</h3>
      {#if meta || state !== 'ok'}
        <p class="meta">
          {#if state === 'stale'}<span class="flag">Mellomlagret</span>{/if}
          {#if state === 'error'}<span class="flag err">Utilgjengelig</span>{/if}
          {meta}
        </p>
      {/if}
    </header>
  {/if}
  <div class="body">{@render children?.()}</div>
</section>

<style>
  .block { min-width: 0; min-height: 0; display: flex; flex-direction: column; font-size: 22px; }
  .rule { height: 2px; background: var(--paper); }
  header { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; padding: 12px 0 22px; }
  h3 { margin: 0; font-size: 15px; color: var(--paper); }
  .meta { margin: 0; font-size: 15px; color: var(--muted); white-space: nowrap; font-style: italic; font-family: var(--serif); }
  .flag { font-family: var(--sans); font-style: normal; font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--ochre); margin-right: 10px; }
  .flag.err { color: var(--signal); }
  .body { flex: 1; min-height: 0; position: relative; }
</style>
