/* ─────────────────────────────────────────────────────────────
   One toast API for the whole site. Call it from anywhere, no hook
   needed:  toast.success('Saqlandi')  toast.error(msg)  toast(msg)
   <Toaster/> (mounted once in App) renders and animates them.
   ───────────────────────────────────────────────────────────── */

const listeners = new Set();
let queue = [];
let seq = 0;

const MAX = 3;
const DEFAULT_MS = { success: 3200, info: 3200, warning: 4500, error: 5500 };

const emit = () => listeners.forEach((fn) => fn(queue));

function push(type, message, opts = {}) {
  if (!message) return null;
  const text = typeof message === 'string' ? message : String(message);
  // The same message twice in a row only restarts the existing toast.
  const same = queue.find((t) => t.text === text && t.type === type && !t.leaving);
  if (same) {
    same.bump = (same.bump || 0) + 1;
    queue = [...queue];
    emit();
    return same.id;
  }
  const id = opts.id || `t${++seq}`;
  const item = {
    id,
    type,
    text,
    title: opts.title,
    duration: opts.duration ?? DEFAULT_MS[type] ?? 3200,
    action: opts.action, // { label, onClick }
  };
  queue = [...queue, item];
  // Oldest leaves first when the stack is full.
  const visible = queue.filter((t) => !t.leaving);
  if (visible.length > MAX) visible[0].leaving = true;
  emit();
  return id;
}

export function toast(message, opts) { return push('info', message, opts); }
toast.success = (m, o) => push('success', m, o);
toast.error = (m, o) => push('error', m, o);
toast.info = (m, o) => push('info', m, o);
toast.warning = (m, o) => push('warning', m, o);
toast.warn = toast.warning;

/** Starts the exit animation; the Toaster removes it when done. */
toast.dismiss = (id) => {
  queue = queue.map((t) => (id == null || t.id === id ? { ...t, leaving: true } : t));
  emit();
};

/** Shows a pending toast while the promise runs, then its outcome. */
toast.promise = async (promise, { pending, success, error }) => {
  const id = push('info', pending, { duration: 60_000 });
  try {
    const res = await promise;
    toast.dismiss(id);
    if (success) push('success', typeof success === 'function' ? success(res) : success);
    return res;
  } catch (err) {
    toast.dismiss(id);
    if (error) push('error', typeof error === 'function' ? error(err) : error);
    throw err;
  }
};

// Internal: used by <Toaster/>.
export function subscribeToasts(fn) {
  listeners.add(fn);
  fn(queue);
  return () => listeners.delete(fn);
}
export function removeToast(id) {
  queue = queue.filter((t) => t.id !== id);
  emit();
}
