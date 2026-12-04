<script>
  // Search field for one list. Filters from 3 characters. The keyboard icon opens the
  // floating on-screen keyboard, which then types into this field.
  import { getContext } from 'svelte';
  import { kb, attachKeyboard, toggleKeyboard } from './keyboard.svelte.js';

  let { value = $bindable(''), placeholder = 'Søk i listen', hint = '' } = $props();
  const pause = getContext('pause');

  let input;
  const self = {
    insert(t) { value = (value + t).slice(0, 80); input?.focus(); },
    backspace() { value = value.slice(0, -1); input?.focus(); },
    clear() { value = ''; input?.focus(); },
    focus() { input?.focus(); },
  };
  const active = $derived(kb.open && kb.target === self);

  $effect(() => { if (value) pause?.(); });
</script>

<div class="search" class:active>
  <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 L21 21" /></svg>
  <input
    bind:this={input}
    bind:value
    type="search"
    inputmode={kb.open ? 'none' : 'search'}
    autocomplete="off"
    spellcheck="false"
    maxlength="80"
    {placeholder}
    aria-label={placeholder}
    onfocus={() => attachKeyboard(self)}
  />
  {#if value}
    {#if value.trim().length < 3}<span class="hint">minst 3 tegn</span>{:else if hint}<span class="hint">{hint}</span>{/if}
    <button class="btn" onclick={() => self.clear()} aria-label="Tøm søk">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6 L18 18 M18 6 L6 18" /></svg>
    </button>
  {/if}
  <button class="btn kbd" class:on={active} onclick={() => toggleKeyboard(self)} aria-label="Skjermtastatur" aria-pressed={active}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="1.5" /><path d="M6 10h1M9 10h1M12 10h1M15 10h1M18 10h1M6 13h1M18 13h1M9 13.5h6" /></svg>
  </button>
</div>

<style>
  .search {
    display: flex;
    align-items: center;
    gap: 10px;
    border: 1px solid var(--rule);
    padding: 0 6px 0 14px;
    height: 56px;
    margin-bottom: 14px;
    font-size: 19px;
    transition: border-color 0.2s;
  }
  .search:focus-within, .search.active { border-color: var(--paper); }
  .icon { width: 22px; height: 22px; flex: none; fill: none; stroke: var(--muted); stroke-width: 2; }
  input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: transparent;
    font: inherit;
    color: var(--paper);
    user-select: text;
    -webkit-user-select: text;
  }
  input::placeholder { color: var(--faint); }
  input::-webkit-search-cancel-button { display: none; }
  .hint { font-size: 14px; color: var(--muted); white-space: nowrap; }
  .btn {
    all: unset;
    box-sizing: border-box;
    width: 46px;
    height: 44px;
    display: grid;
    place-items: center;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .btn:active { background: var(--rule-soft); }
  .btn svg { width: 24px; height: 24px; fill: none; stroke: var(--paper-2); stroke-width: 1.8; stroke-linecap: round; }
  .kbd { border-left: 1px solid var(--rule-soft); width: 54px; }
  .kbd.on svg { stroke: var(--signal); }
</style>
