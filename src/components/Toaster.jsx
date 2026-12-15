import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';
import { gsap, useGSAP, prefersReducedMotion } from '../motion/gsap';
import { subscribeToasts, removeToast, toast } from '../motion/toast';
import './Toaster.css';

const ICONS = { success: CheckCircle2, error: XCircle, warning: AlertTriangle, info: Info };

function ToastItem({ item }) {
  const ref = useRef(null);
  const barRef = useRef(null);
  const timer = useRef(null);
  const gone = useRef(false);
  const Icon = ICONS[item.type] || Info;

  useGSAP(() => {
    const el = ref.current;
    if (prefersReducedMotion()) {
      gsap.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 });
    } else {
      gsap.timeline()
        .fromTo(el, { autoAlpha: 0, y: -28, scale: 0.94 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.5, ease: 'back.out(1.7)' })
        .fromTo(el.querySelector('.toast-icon'), { scale: 0, rotate: -40 }, { scale: 1, rotate: 0, duration: 0.45, ease: 'back.out(2.4)' }, 0.12);
    }
  }, { scope: ref });

  // The thread under the toast unwinds as the time runs out; hover or focus holds it.
  // Restarts when the same message is raised again (item.bump).
  useEffect(() => {
    const tween = gsap.fromTo(barRef.current, { scaleX: 1 }, {
      scaleX: 0, duration: item.duration / 1000, ease: 'none',
      onComplete: () => toast.dismiss(item.id),
    });
    timer.current = tween;
    return () => tween.kill();
  }, [item.bump, item.duration, item.id]);

  // Restart nudge when the same message is raised again.
  useEffect(() => {
    if (!item.bump || prefersReducedMotion()) return;
    gsap.fromTo(ref.current, { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1, 0.35)' });
  }, [item.bump]);

  useEffect(() => {
    if (!item.leaving || gone.current) return;
    gone.current = true;
    timer.current?.kill();
    const el = ref.current;
    if (prefersReducedMotion()) {
      gsap.to(el, { autoAlpha: 0, duration: 0.15, onComplete: () => removeToast(item.id) });
      return;
    }
    gsap.timeline({ onComplete: () => removeToast(item.id) })
      .to(el, { autoAlpha: 0, y: -14, scale: 0.95, duration: 0.25, ease: 'power2.in' })
      .to(el, { height: 0, marginBottom: 0, paddingTop: 0, paddingBottom: 0, duration: 0.22, ease: 'power2.inOut' }, '-=0.05');
  }, [item.leaving, item.id]);

  // Swipe sideways to dismiss (touch and mouse).
  const drag = useRef(null);
  const onPointerDown = (e) => {
    if (e.target.closest('button')) return;
    drag.current = { x: e.clientX, dx: 0 };
    ref.current.setPointerCapture?.(e.pointerId);
    timer.current?.pause();
  };
  const onPointerMove = (e) => {
    if (!drag.current) return;
    drag.current.dx = e.clientX - drag.current.x;
    gsap.set(ref.current, { x: drag.current.dx, opacity: 1 - Math.min(Math.abs(drag.current.dx) / 220, 0.7) });
  };
  const onPointerUp = () => {
    if (!drag.current) return;
    const { dx } = drag.current;
    drag.current = null;
    if (Math.abs(dx) > 80) {
      gone.current = true;
      gsap.to(ref.current, {
        x: dx > 0 ? 420 : -420, autoAlpha: 0, duration: 0.25, ease: 'power2.in',
        onComplete: () => removeToast(item.id),
      });
    } else {
      gsap.to(ref.current, { x: 0, opacity: 1, duration: 0.35, ease: 'back.out(2)' });
      timer.current?.resume();
    }
  };

  return (
    <div
      ref={ref}
      className={`toast toast-${item.type}`}
      role={item.type === 'error' ? 'alert' : 'status'}
      onMouseEnter={() => timer.current?.pause()}
      onMouseLeave={() => !drag.current && timer.current?.resume()}
      onFocus={() => timer.current?.pause()}
      onBlur={() => timer.current?.resume()}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <span className="toast-icon" aria-hidden="true"><Icon size={18} strokeWidth={2.2} /></span>
      <div className="toast-body">
        {item.title && <strong>{item.title}</strong>}
        <p>{item.text}</p>
      </div>
      {item.action && (
        <button type="button" className="toast-action" onClick={() => { item.action.onClick?.(); toast.dismiss(item.id); }}>
          {item.action.label}
        </button>
      )}
      <button type="button" className="toast-x" onClick={() => toast.dismiss(item.id)} aria-label="Yopish">
        <X size={15} />
      </button>
      <span className="toast-thread" ref={barRef} aria-hidden="true" />
    </div>
  );
}

export default function Toaster() {
  const [items, setItems] = useState([]);
  useEffect(() => subscribeToasts(setItems), []);

  return createPortal(
    <div className="toaster" aria-live="polite" aria-relevant="additions">
      {items.map((t) => <ToastItem key={t.id} item={t} />)}
    </div>,
    document.body,
  );
}
