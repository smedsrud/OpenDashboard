<script>
  let { title, meta = '', state = 'ok', span = 12, children } = $props();
</script>

<section class="panel span-{span}" aria-label={title}>
  <header>
    <h2>{title}</h2>
    {#if meta}
      <p class="meta">
        {#if state !== 'ok'}<span class="flag {state}">{state === 'stale' ? 'Mellomlagret' : 'Utilgjengelig'}</span>{/if}
        {meta}
      </p>
    {/if}
  </header>
  <div class="body">
    {@render children?.()}
  </div>
</section>

<style>
  .panel {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    padding: 18px 20px 20px;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  header {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 2px 12px;
    flex-wrap: wrap;
    margin-bottom: 14px;
  }
  h2 {
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.01em;
    margin: 0;
    color: var(--ink);
  }
  .meta {
    margin: 0;
    font-size: 12px;
    color: var(--muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .flag {
    display: inline-block;
    font-size: 11px;
    font-weight: 600;
    padding: 1px 6px;
    border-radius: 3px;
    margin-right: 6px;
  }
  .flag.stale { background: var(--amber-soft); color: var(--amber); }
  .flag.error { background: var(--red-soft); color: var(--red); }
  .body { flex: 1; min-width: 0; }
</style>
