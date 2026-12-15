/* ─────────────────────────────────────────────────────────────
   ScrollTrigger is only needed below the fold (the buying steps, the
   footer seam), so it is not part of the main bundle: it is fetched the
   first time a scroll scene mounts, and never when motion is reduced.
   ───────────────────────────────────────────────────────────── */
import { gsap, useGSAP, MOTION, prefersReducedMotion } from './gsap';

let loaded = null;
let promise = null;

export function loadScrollTrigger() {
  promise ||= import('gsap/ScrollTrigger').then(({ ScrollTrigger }) => {
    gsap.registerPlugin(ScrollTrigger);
    loaded = ScrollTrigger;
    return ScrollTrigger;
  });
  return promise;
}

/** The plugin if some scene has already loaded it, otherwise null. */
export const scrollTriggerIfLoaded = () => loaded;

/**
 * useGSAP for scroll-driven scenes. `build(ScrollTrigger)` runs inside the
 * component's GSAP context once the plugin is in, under the no-reduced-motion
 * media query, and everything it creates is reverted on unmount as usual.
 */
export function useScrollScene(build, config) {
  useGSAP((_, contextSafe) => {
    if (prefersReducedMotion()) return undefined;
    let alive = true;
    const run = contextSafe((ScrollTrigger) => {
      gsap.matchMedia().add(MOTION.ok, () => build(ScrollTrigger));
    });
    loadScrollTrigger().then((ScrollTrigger) => { if (alive) run(ScrollTrigger); });
    return () => { alive = false; };
  }, config);
}
