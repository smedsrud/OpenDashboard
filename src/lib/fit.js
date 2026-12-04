// Scales the fixed 1920×1080 stage to fill any screen while keeping aspect ratio.
// Uses the CSSOM (element.style), which a strict style-src CSP allows.
export function fit(node, { width = 1920, height = 1080 } = {}) {
  function update() {
    const s = Math.min(window.innerWidth / width, window.innerHeight / height);
    node.style.transform = `translate(-50%, -50%) scale(${s})`;
  }
  update();
  window.addEventListener('resize', update);
  return { destroy: () => window.removeEventListener('resize', update) };
}
