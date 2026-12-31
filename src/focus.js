// The person's typing comes first: pressing a banner's button must not take the focus away from a form field.
const FIELD = 'input,textarea,select,[contenteditable]';
const isField = (el) => !!el?.matches?.(FIELD);

export function press(el) {
  const field = document.activeElement;
  el.click();
  if (!isField(field)) return;
  const giveBack = () => {
    const now = document.activeElement;
    if (now !== field && !isField(now) && field.isConnected) field.focus({ preventScroll: true });
  };
  giveBack();
  setTimeout(giveBack, 0);
}

let lastUse = -Infinity;
export function watchTyping() {
  for (const type of ['keydown', 'pointerdown']) {
    window.addEventListener(type, (e) => e.isTrusted && isField(e.composedPath()[0]) && (lastUse = performance.now()), { capture: true, passive: true });
  }
}
export const isTyping = () => performance.now() - lastUse < 4000;
