// Shared state for the on-screen keyboard: whether it is open and which search field it types into.
export const kb = $state({
  open: false,
  target: null, // { insert(text), backspace(), clear(), focus() }
});

export function attachKeyboard(target) {
  kb.target = target;
}

export function toggleKeyboard(target) {
  if (target) kb.target = target;
  kb.open = !kb.open;
  if (kb.open) kb.target?.focus();
}
