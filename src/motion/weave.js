import { gsap } from './gsap';

/**
 * The abr (ikat) band is woven in from left to right, the way the threads
 * run across the loom. Used for the hero seam on load and the footer seam on
 * scroll; nowhere else, so it stays a signature and not a habit.
 */
export function weaveIn(el, vars = {}) {
  return gsap.fromTo(
    el,
    { clipPath: 'inset(0 100% 0 0)' },
    { clipPath: 'inset(0 0% 0 0)', duration: 1.3, ease: 'power2.inOut', clearProps: 'clipPath', ...vars },
  );
}
