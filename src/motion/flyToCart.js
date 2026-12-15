import { gsap, prefersReducedMotion } from './gsap';

// The cart is in the header on desktop and in the bottom bar on phones.
const CART_TARGETS = '#cart-btn, .mobile-bottom-nav a[href="/cart"]';

const isShown = (el) => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
};

/**
 * Answers "add to cart" by showing where the item went: a copy of the
 * product's arch-framed photo arcs into whichever cart icon is on screen, and
 * the icon gives a small nod as it lands. Purely visual; the cart state has
 * already changed by the time this runs.
 *
 * @param {HTMLImageElement | null} img the product photo that was added
 */
export function flyToCart(img) {
  if (!img || prefersReducedMotion()) return;
  const target = [...document.querySelectorAll(CART_TARGETS)].find(isShown);
  if (!target) return;

  const from = img.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  if (!from.width) return;

  const ghost = img.cloneNode();
  ghost.removeAttribute('loading');
  ghost.className = 'cart-ghost ravoq';
  ghost.setAttribute('aria-hidden', 'true');
  Object.assign(ghost.style, {
    position: 'fixed',
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
    objectFit: 'cover',
    zIndex: 2000,
    pointerEvents: 'none',
    willChange: 'transform, opacity',
  });
  document.body.appendChild(ghost);

  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const scale = Math.max(22 / from.width, 0.06);

  gsap.timeline({ onComplete: () => ghost.remove() })
    // x and y on different curves draw an arc rather than a straight line
    .to(ghost, { x: dx, duration: 0.75, ease: 'power1.inOut' }, 0)
    .to(ghost, { y: dy, duration: 0.75, ease: dy < 0 ? 'power2.in' : 'back.in(1.2)' }, 0)
    .to(ghost, { scale, duration: 0.75, ease: 'power2.in' }, 0)
    .to(ghost, { autoAlpha: 0, duration: 0.15 }, 0.65)
    .fromTo(
      target,
      { scale: 1 },
      { scale: 1.18, duration: 0.14, yoyo: true, repeat: 1, ease: 'power1.out', clearProps: 'scale' },
      0.7,
    );
}
