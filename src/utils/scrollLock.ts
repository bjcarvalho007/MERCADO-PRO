/**
 * Ref-counted body scroll lock utility.
 * Prevents stacked or rapidly toggled modals from leaving `overflow: hidden`
 * permanently stuck on `document.body`.
 */
let activeLocks = 0;

export function lockBodyScroll(): () => void {
  if (typeof document === 'undefined') {
    return () => {};
  }

  activeLocks += 1;
  if (activeLocks === 1) {
    document.body.style.overflow = 'hidden';
  }

  let released = false;
  return () => {
    if (released) return;
    released = true;
    activeLocks = Math.max(0, activeLocks - 1);
    if (activeLocks === 0) {
      document.body.style.overflow = '';
    }
  };
}

export function resetBodyScrollLock(): void {
  if (typeof document === 'undefined') return;
  activeLocks = 0;
  document.body.style.overflow = '';
  document.body.style.pointerEvents = '';
}
