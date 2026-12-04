<script>
  // Endless news ticker. Content is duplicated once so the CSS loop is seamless.
  let { items = [] } = $props();
  const list = $derived(items.slice(0, 40));
</script>

<div class="ticker" aria-hidden="true">
  <div class="label">Siste</div>
  <div class="viewport">
    {#key list.map((i) => i.text).join('|')}
      <div class="track">
        {#each [0, 1] as copy (copy)}
          <div class="run">
            {#each list as it, i (copy + '-' + i)}
              <span class="item"><span class="kind {it.tone}">{it.kind}</span>{it.text}</span>
            {/each}
          </div>
        {/each}
      </div>
    {/key}
  </div>
</div>

<style>
  .ticker {
    min-width: 0;
    height: 64px;
    display: flex;
    align-items: stretch;
    border-top: 1px solid var(--rule);
    background: var(--bg);
    font-size: 21px;
  }
  .label {
    display: flex;
    align-items: center;
    padding: 0 26px 0 64px;
    font-weight: 700;
    font-stretch: 82%;
    font-size: 0.7em;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--bg);
    background: var(--signal);
    padding-right: 30px;
  }
  .viewport { flex: 1; min-width: 0; overflow: hidden; position: relative; }
  .viewport::before, .viewport::after {
    content: '';
    position: absolute;
    top: 0; bottom: 0;
    width: 80px;
    z-index: 1;
  }
  .viewport::before { left: 0; background: linear-gradient(90deg, var(--bg), transparent); }
  .viewport::after { right: 0; background: linear-gradient(270deg, var(--bg), transparent); }
  .track { display: flex; width: max-content; height: 100%; animation: scroll 240s linear infinite; }
  .run { display: flex; align-items: center; }
  .item { white-space: nowrap; padding: 0 2.4em 0 0; color: var(--paper-2); font-family: var(--serif); }
  .item::after { content: '/'; color: var(--faint); margin-left: 2.4em; font-family: var(--sans); }
  .kind { font-family: var(--sans); font-stretch: 82%; font-size: 0.66em; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; margin-right: 0.8em; color: var(--muted); }
  .kind.red { color: var(--signal); }
  .kind.amber { color: var(--ochre); }
  @keyframes scroll { from { transform: translateX(0); } to { transform: translateX(-50%); } }
</style>
