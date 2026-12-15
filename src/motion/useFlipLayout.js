import { useCallback, useLayoutEffect, useRef } from 'react';
import { Flip } from 'gsap/Flip';
import { gsap, prefersReducedMotion } from './gsap';

// Registered here, not in gsap.js, so Flip ships with the catalogue chunk only.
gsap.registerPlugin(Flip);

const MAX_ITEMS = 48; // beyond this the browser pays more than the eye gains

/**
 * Animates a list from its old layout to its new one when the person changes
 * it (filters, sort, grid/list). Call `capture()` right before the state
 * change; after React commits, items that stayed glide to their new places
 * and new ones fade in. React keeps the same DOM node for the same key, so
 * Flip matches items by element without extra ids.
 *
 * @param {React.RefObject<Element>} scopeRef container of the items
 * @param {string} selector the items
 * @returns {() => void} capture
 */
export function useFlipLayout(scopeRef, selector) {
  const pending = useRef(null);
  const running = useRef(null);

  const capture = useCallback(() => {
    if (prefersReducedMotion()) return;
    const items = scopeRef.current?.querySelectorAll(selector);
    if (!items?.length || items.length > MAX_ITEMS) return;
    pending.current = Flip.getState(items);
  }, [scopeRef, selector]);

  // Runs after every commit, but only does work when a capture is waiting.
  useLayoutEffect(() => {
    const state = pending.current;
    if (!state) return;
    pending.current = null;

    const items = scopeRef.current?.querySelectorAll(selector);
    if (!items?.length || items.length > MAX_ITEMS) return;

    running.current?.progress(1);
    running.current = Flip.from(state, {
      targets: items,
      duration: 0.55,
      ease: 'hunar',
      stagger: 0.015,
      onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.45, delay: 0.1 }),
    });
  });

  return capture;
}
