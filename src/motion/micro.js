/* ─────────────────────────────────────────────────────────────
   Small answers to the visitor's own actions, wired once for the whole
   site from App with event delegation, so no component has to opt in:
   - every button gives a short press and springs back on release;
   - a heart that is switched on bursts into a few coloured seeds;
   - a counter badge nods when its number changes (useBump).
   Nothing here runs on its own, and all of it is off for reduced motion.
   ───────────────────────────────────────────────────────────── */
import { useEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from './gsap';

const PRESSABLE = '.btn, .icon-btn, button, [role="button"], .chip, .mbn-item';
const SKIP = '[data-no-press], .toast, input, select, textarea';
const HEARTS = '.pc-wish, .pd-wish, [data-heart]';

function pressTarget(e) {
  if (e.button !== 0 && e.pointerType === 'mouse') return null;
  const el = e.target.closest?.(PRESSABLE);
  if (!el || el.matches(SKIP) || el.closest(SKIP) || el.disabled || el.getAttribute('aria-disabled') === 'true') return null;
  const { width, height } = el.getBoundingClientRect();
  if (width > 420 || height > 160) return null; // cards and rows are left alone
  return el;
}

function press(el) {
  const small = el.offsetWidth < 64;
  el.classList.add('is-gsap-pressing');
  gsap.to(el, { scale: small ? 0.88 : 0.96, duration: 0.12, ease: 'power2.out', overwrite: 'auto' });
}

function release(el) {
  gsap.to(el, {
    scale: 1, duration: 0.5, ease: 'elastic.out(1.1, 0.45)', overwrite: 'auto',
    onComplete: () => { el.classList.remove('is-gsap-pressing'); gsap.set(el, { clearProps: 'scale,transform' }); },
  });
}

function burst(el) {
  const r = el.getBoundingClientRect();
  const host = document.createElement('span');
  host.className = 'heart-burst';
  host.setAttribute('aria-hidden', 'true');
  host.style.left = `${r.left + r.width / 2}px`;
  host.style.top = `${r.top + r.height / 2}px`;
  const seeds = Array.from({ length: 8 }, () => host.appendChild(document.createElement('i')));
  document.body.appendChild(host);

  const tl = gsap.timeline({ onComplete: () => host.remove() });
  seeds.forEach((seed, i) => {
    const angle = (i / seeds.length) * Math.PI * 2 + gsap.utils.random(-0.25, 0.25);
    const dist = gsap.utils.random(18, 30);
    tl.fromTo(seed, { x: 0, y: 0, scale: 1, opacity: 1 }, {
      x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, scale: 0.2, opacity: 0,
      duration: 0.6, ease: 'power3.out',
    }, 0);
  });

  const icon = el.querySelector('svg') || el;
  gsap.fromTo(icon, { scale: 0.6 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1.2, 0.4)', clearProps: 'scale,transform' });
}

export function useMicroInteractions() {
  useEffect(() => {
    let current = null;

    const onDown = (e) => {
      if (prefersReducedMotion()) return;
      const el = pressTarget(e);
      if (!el) return;
      current = el;
      press(el);
    };
    const onUp = () => {
      if (!current) return;
      release(current);
      current = null;
    };
    const onClick = (e) => {
      const heart = e.target.closest?.(HEARTS);
      if (!heart || prefersReducedMotion()) return;
      // React applies the click's state change synchronously after this capture handler; read it next task.
      setTimeout(() => {
        if (heart.getAttribute('aria-pressed') === 'true' || heart.classList.contains('is-on')) burst(heart);
      }, 0);
    };

    document.addEventListener('pointerdown', onDown, { passive: true, capture: true });
    document.addEventListener('pointerup', onUp, { passive: true, capture: true });
    document.addEventListener('pointercancel', onUp, { passive: true, capture: true });
    window.addEventListener('blur', onUp);
    // Capture phase: cards call stopPropagation on their buttons.
    document.addEventListener('click', onClick, true);
    return () => {
      document.removeEventListener('pointerdown', onDown, { capture: true });
      document.removeEventListener('pointerup', onUp, { capture: true });
      document.removeEventListener('pointercancel', onUp, { capture: true });
      window.removeEventListener('blur', onUp);
      document.removeEventListener('click', onClick, true);
    };
  }, []);
}

/** Gives the element a short nod whenever `value` goes up (badge counters). */
export function useBump(value) {
  const ref = useRef(null);
  const prev = useRef(value);
  useEffect(() => {
    const grew = value > prev.current;
    prev.current = value;
    if (!grew || !ref.current || prefersReducedMotion()) return;
    gsap.fromTo(ref.current, { scale: 1.6 }, { scale: 1, duration: 0.55, ease: 'elastic.out(1.2, 0.4)', clearProps: 'scale,transform' });
  }, [value]);
  return ref;
}
