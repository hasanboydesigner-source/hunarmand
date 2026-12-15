import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { gsap, prefersReducedMotion } from '../motion/gsap';
import './Modal.css';

// The backdrop fades, the panel rises (or slides up as a sheet on phones), and its
// sections follow a beat later so the eye lands on the title first.
function animateIn(panel) {
  if (!panel || prefersReducedMotion()) return null;
  const sheet = window.matchMedia('(max-width: 600px)').matches;
  const parts = panel.querySelectorAll(':scope > .modal-head, :scope > .modal-body, :scope > .modal-foot');
  return gsap.timeline()
    .fromTo(panel.parentElement, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'power1.out', clearProps: 'opacity' }, 0)
    .fromTo(panel,
      sheet ? { yPercent: 100 } : { opacity: 0, y: 22, scale: 0.97 },
      sheet
        ? { yPercent: 0, duration: 0.42, ease: 'expo.out', clearProps: 'transform' }
        : { opacity: 1, y: 0, scale: 1, duration: 0.42, ease: 'back.out(1.5)', clearProps: 'opacity,transform' },
      0)
    .fromTo(parts, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.3, stagger: 0.05, ease: 'power2.out', clearProps: 'opacity,transform' }, 0.1);
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Open dialogs, newest last. Only the top one reacts to Escape/Tab; the last to close restores scroll.
const stack = [];

/**
 * One dialog for the whole site.
 * - Rendered in a portal, so parent overflow/transform never clips it.
 * - Escape and a click on the backdrop close it; Tab stays inside it.
 * - Focus moves to the first field (or the close button) and returns to the opener on close.
 * - On phones it becomes a bottom sheet.
 *
 * size: 'sm' (420px) | 'md' (560px, default) | 'lg' (760px)
 * focusFirstField: false keeps the phone keyboard closed (focus goes to the close button).
 */
export default function Modal({ title, description, onClose, children, footer, size = 'md', busy = false, className = '', focusFirstField = true }) {
  const ref = useRef(null);
  const titleId = useId();
  const descId = useId();
  const onCloseRef = useRef(onClose);
  const busyRef = useRef(busy);
  useEffect(() => { onCloseRef.current = onClose; busyRef.current = busy; }, [onClose, busy]);

  useEffect(() => {
    const opener = document.activeElement;
    const box = ref.current;
    const first = box?.querySelector('[data-autofocus]')
      || (focusFirstField && box?.querySelector('.modal-body :is(input:not([type="file"]):not([type="radio"]):not([type="checkbox"]), textarea, select):not([disabled])'))
      || box?.querySelector('.modal-x');
    first?.focus({ preventScroll: true });
    const intro = animateIn(box);

    const token = {};
    stack.push(token);
    const onKey = (e) => {
      if (stack[stack.length - 1] !== token) return;
      if (e.key === 'Escape' && !busyRef.current) { e.stopPropagation(); onCloseRef.current?.(); return; }
      if (e.key !== 'Tab' || !box) return;
      const items = [...box.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const firstEl = items[0];
      const lastEl = items[items.length - 1];
      if (e.shiftKey && document.activeElement === firstEl) { e.preventDefault(); lastEl.focus(); }
      else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); firstEl.focus(); }
    };
    document.addEventListener('keydown', onKey);

    if (stack.length === 1) document.body.style.overflow = 'hidden';

    return () => {
      intro?.kill();
      document.removeEventListener('keydown', onKey);
      stack.splice(stack.indexOf(token), 1);
      if (stack.length === 0) document.body.style.overflow = '';
      opener?.focus?.();
    };
  }, []);

  return createPortal(
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose?.(); }}>
      <div
        ref={ref}
        className={`modal-panel modal-${size} ${className}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
      >
        <header className="modal-head">
          <div className="modal-head-text">
            <h2 id={titleId}>{title}</h2>
            {description && <p id={descId}>{description}</p>}
          </div>
          <button type="button" className="modal-x" onClick={onClose} disabled={busy} aria-label="Yopish">
            <X size={18} />
          </button>
        </header>
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-foot">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}
