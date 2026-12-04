<script>
  // Vertical scroll area for touch (swipe up) and mouse wheel. Shows a soft fade where
  // there is more content. Scrolling by hand pauses the rotation.
  import { getContext } from 'svelte';

  let { children, fill = true } = $props();
  const pause = getContext('pause');

  let el;
  let inner;
  let more = $state(false);
  let above = $state(false);

  function check() {
    if (!el) return;
    more = el.scrollTop + el.clientHeight < el.scrollHeight - 4;
    above = el.scrollTop > 4;
  }

  $effect(() => {
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    if (inner) ro.observe(inner);
    return () => ro.disconnect();
  });

  function onscroll() {
    check();
    pause?.();
  }
</script>

<div class="wrap" class:fill class:more class:above>
  <div class="scroll" bind:this={el} {onscroll}>
    <div bind:this={inner}>{@render children?.()}</div>
  </div>
</div>

<style>
  .wrap { position: relative; min-height: 0; display: flex; flex-direction: column; }
  .wrap.fill { position: absolute; inset: 0; }
  .scroll {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    touch-action: pan-y;
    scrollbar-width: thin;
    scrollbar-color: var(--rule) transparent;
  }
  .wrap::before, .wrap::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    height: 56px;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.3s;
    z-index: 1;
  }
  .wrap::before { top: 0; background: linear-gradient(var(--bg), transparent); }
  .wrap::after { bottom: 0; background: linear-gradient(transparent, var(--bg)); }
  .wrap.above::before, .wrap.more::after { opacity: 1; }
</style>
