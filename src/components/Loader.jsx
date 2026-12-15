import { useRef } from 'react';
import { gsap, useGSAP, prefersReducedMotion } from '../motion/gsap';
import './Loaders.css';

// Four almond (bodom) petals of a suzani rosette.
const PETALS = [0, 90, 180, 270];

/**
 * The site's loading mark: the petals of a rosette fill in one after
 * another while the whole flower turns slowly, like a stamp being inked.
 * size: px of the mark; label: read by screen readers and shown below if `showLabel`.
 */
export default function Loader({ size = 44, label = 'Yuklanmoqda', showLabel = false, className = '' }) {
  const ref = useRef(null);

  useGSAP(() => {
    if (prefersReducedMotion()) return;
    const petals = gsap.utils.toArray('.rosette-petal', ref.current);
    gsap.to(ref.current.querySelector('.rosette'), { rotate: 360, duration: 6, ease: 'none', repeat: -1, transformOrigin: '50% 50%' });
    gsap.timeline({ repeat: -1 })
      .fromTo(petals, { scale: 0.55, opacity: 0.25 }, {
        scale: 1, opacity: 1, duration: 0.42, ease: 'back.out(2)', stagger: 0.16, transformOrigin: '50% 100%',
      })
      .to(petals, { scale: 0.55, opacity: 0.25, duration: 0.35, ease: 'power2.in', stagger: 0.16, transformOrigin: '50% 100%' }, '+=0.15');
    gsap.fromTo(ref.current.querySelector('.rosette-core'), { scale: 0.7 }, {
      scale: 1.1, duration: 0.6, yoyo: true, repeat: -1, ease: 'sine.inOut', transformOrigin: '50% 50%',
    });
  }, { scope: ref });

  return (
    <div ref={ref} className={`loader ${className}`} role="status" aria-label={label}>
      <svg className="rosette" width={size} height={size} viewBox="-24 -24 48 48" aria-hidden="true">
        {PETALS.map((deg, i) => (
          <g key={deg} transform={`rotate(${deg})`}>
            <path
              className={`rosette-petal rosette-petal-${i}`}
              d="M0 -3 C 6 -8, 6 -16, 0 -22 C -6 -16, -6 -8, 0 -3 Z"
            />
          </g>
        ))}
        <circle className="rosette-core" r="3.4" />
      </svg>
      {showLabel && <span className="loader-label">{label}…</span>}
    </div>
  );
}
