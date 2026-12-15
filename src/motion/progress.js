/* ─────────────────────────────────────────────────────────────
   Counts work the visitor is waiting for: API requests (src/lib/http.js)
   and lazy page chunks (PageFallback in App). <TopProgress/> draws it.
   Requests sent with { silent: true } (polling, chat) are not counted.
   ───────────────────────────────────────────────────────────── */

const listeners = new Set();
let pending = 0;

const emit = () => listeners.forEach((fn) => fn(pending));

export function startProgress() { pending += 1; emit(); }
export function doneProgress() { pending = Math.max(0, pending - 1); emit(); }

export function subscribeProgress(fn) {
  listeners.add(fn);
  fn(pending);
  return () => listeners.delete(fn);
}
