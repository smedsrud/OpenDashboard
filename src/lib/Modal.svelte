<script>
  import { fade, fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import Scroll from './Scroll.svelte';

  let { detail, onclose } = $props();
</script>

<div class="backdrop" transition:fade={{ duration: 250 }} onclick={onclose} role="presentation"></div>
<div class="panel" role="dialog" aria-modal="true" aria-label={detail.title} in:fly={{ y: 60, duration: 450, easing: cubicOut }} out:fly={{ y: 30, duration: 200 }}>
  <header>
    <div>
      <h2>{detail.title}{#if detail.flag}<span class="flag caps">{detail.flag}</span>{/if}</h2>
      {#if detail.subtitle}<p class="sub">{detail.subtitle}</p>{/if}
    </div>
    <button class="close" onclick={onclose} aria-label="Lukk">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5 L19 19 M19 5 L5 19" /></svg>
    </button>
  </header>

  <Scroll fill={false}>
  <div class="cols">
    {#if detail.facts.length}
      <dl>
        {#each detail.facts as [label, value] (label)}
          <dt class="caps">{label}</dt>
          <dd>{value}</dd>
        {/each}
      </dl>
    {/if}
    <div class="text">
      {#each detail.body as [heading, text] (heading)}
        <h3 class="caps">{heading}</h3>
        <p>{text}</p>
      {/each}
      {#if detail.sources.length}
        <h3 class="caps">Kilde</h3>
        {#each detail.sources as s (s)}<p class="src">{s}</p>{/each}
      {/if}
    </div>
  </div>
  </Scroll>
</div>

<style>
  .backdrop { position: absolute; inset: 0; background: rgba(21, 19, 15, 0.35); z-index: 20; }
  .panel {
    position: absolute;
    left: 50%;
    top: 50%;
    translate: -50% -50%;
    width: 1360px;
    max-height: 900px;
    display: flex;
    flex-direction: column;
    background: var(--bg);
    border-top: 6px solid var(--signal);
    box-shadow: 0 30px 80px rgba(21, 19, 15, 0.25);
    z-index: 21;
    padding: 44px 56px 28px;
    font-size: 22px;
  }
  header { display: flex; justify-content: space-between; gap: 40px; align-items: flex-start; }
  .flag { font-size: 14px; letter-spacing: 0.08em; vertical-align: middle; margin-left: 18px; color: var(--bg); background: var(--signal); padding: 4px 10px; }
  h2 { margin: 0; font-size: 48px; font-weight: 600; letter-spacing: -0.03em; line-height: 1.08; }
  .sub { margin: 10px 0 0; font-size: 22px; color: var(--paper-2); }
  .close {
    flex: none;
    width: 72px;
    height: 72px;
    border: 1px solid var(--rule);
    background: var(--bg);
    display: grid;
    place-items: center;
    cursor: pointer;
  }
  .close:active { background: var(--rule-soft); }
  .close svg { width: 30px; height: 30px; stroke: var(--paper); stroke-width: 2; fill: none; }
  header { flex: none; padding-bottom: 28px; border-bottom: 2px solid var(--paper); }
  .cols { display: grid; grid-template-columns: 480px 1fr; gap: 56px; padding: 28px 0 24px; }
  dl { margin: 0; display: grid; grid-template-columns: 1fr; }
  dt { font-size: 13px; color: var(--muted); margin-top: 18px; }
  dt:first-child { margin-top: 0; }
  dd { margin: 4px 0 0; font-size: 21px; overflow-wrap: anywhere; }
  h3 { font-size: 13px; color: var(--muted); margin: 22px 0 6px; font-weight: 600; }
  h3:first-child { margin-top: 0; }
  .text p { margin: 0; line-height: 1.5; color: var(--paper-2); }
  .src { font-size: 19px; color: var(--paper) !important; overflow-wrap: anywhere; }
</style>
