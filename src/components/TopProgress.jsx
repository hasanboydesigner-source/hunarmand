import { useEffect, useRef } from 'react';
import { gsap } from '../motion/gsap';
import { subscribeProgress } from '../motion/progress';
import './Loaders.css';

/**
 * A thin thread across the top of the window while pages or data load.
 * It waits 180ms before showing, so fast responses never flash it, creeps
 * towards 90% while work is pending, then runs to the end and fades.
 */
export default function TopProgress() {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    let showTimer = null;
    let creep = null;
    let active = false;

    const begin = () => {
      active = true;
      gsap.killTweensOf(el);
      gsap.set(el, { scaleX: 0, autoAlpha: 1 });
      creep = gsap.to(el, { scaleX: 0.9, duration: 8, ease: 'expo.out' });
    };

    const finish = () => {
      if (!active) return;
      active = false;
      creep?.kill();
      gsap.timeline()
        .to(el, { scaleX: 1, duration: 0.25, ease: 'power2.out' })
        .to(el, { autoAlpha: 0, duration: 0.3 }, '+=0.05');
    };

    const unsubscribe = subscribeProgress((count) => {
      if (count > 0) {
        if (!active && !showTimer) showTimer = setTimeout(() => { showTimer = null; begin(); }, 180);
      } else {
        clearTimeout(showTimer);
        showTimer = null;
        finish();
      }
    });
    return () => { unsubscribe(); clearTimeout(showTimer); creep?.kill(); };
  }, []);

  return <div ref={ref} className="top-progress" aria-hidden="true" />;
}
