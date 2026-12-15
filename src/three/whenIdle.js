/**
 * Runs cb once the page has loaded and the browser has a quiet moment (or
 * after timeout ms at the latest). Returns a cancel function.
 */
export function whenIdle(cb, timeout = 1500) {
  let idleId;
  let timer;
  const run = () => {
    if (window.requestIdleCallback) idleId = requestIdleCallback(cb, { timeout });
    else timer = setTimeout(cb, 200);
  };
  if (document.readyState === 'complete') run();
  else window.addEventListener('load', run, { once: true });
  return () => {
    window.removeEventListener('load', run);
    if (idleId) cancelIdleCallback(idleId);
    clearTimeout(timer);
  };
}

const INTENT_EVENTS = ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'scroll', 'keydown'];

/**
 * Runs cb (at the next idle moment) once the visitor shows a sign of life:
 * moves the pointer, touches, scrolls or presses a key, or after `fallback`
 * ms if they do none of these. Heavy, optional work such as a 3D scene then
 * never competes with the page's own first load. Returns a cancel function.
 */
export function afterFirstIntent(cb, { fallback = 2000 } = {}) {
  let cancelIdle = () => {};
  let fired = false;
  const go = () => {
    if (fired) return;
    fired = true;
    cleanup();
    cancelIdle = whenIdle(cb, 800);
  };
  const timer = setTimeout(go, fallback);
  const cleanup = () => {
    clearTimeout(timer);
    INTENT_EVENTS.forEach((ev) => window.removeEventListener(ev, go));
  };
  INTENT_EVENTS.forEach((ev) => window.addEventListener(ev, go, { passive: true, once: true }));
  return () => { cleanup(); cancelIdle(); };
}
