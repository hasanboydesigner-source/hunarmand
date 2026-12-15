/* ─────────────────────────────────────────────────────────────
   The single entry point for GSAP. Components import gsap from
   here, never from 'gsap' directly, so every timeline shares the
   same easing and defaults. Only what the first screen needs is
   registered here; heavier plugins load with the code that uses
   them (ScrollTrigger: ./scroll.js, Flip: ./useFlipLayout.js).
   ───────────────────────────────────────────────────────────── */
import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP, CustomEase);

// Mirrors --ease in tokens.css: cubic-bezier(0.22, 0.61, 0.36, 1)
CustomEase.create('hunar', '0.22, 0.61, 0.36, 1');

gsap.defaults({ ease: 'hunar', duration: 0.9 });

// Media conditions shared by every gsap.matchMedia() call.
export const MOTION = {
  ok: '(prefers-reduced-motion: no-preference)',
  reduced: '(prefers-reduced-motion: reduce)',
};

/** For one-off, user-triggered effects that are not inside a matchMedia block. */
export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia(MOTION.reduced).matches;

export { gsap, useGSAP };
