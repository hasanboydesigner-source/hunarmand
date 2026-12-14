import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export function Pill({ tone = 'neutral', children }) {
  return <span className={`adm-pill adm-pill-${tone}`}>{children}</span>;
}

export function EmptyState({ title, text, action }) {
  return (
    <div className="adm-empty">
      <p className="adm-empty-title">{title}</p>
      {text && <p className="adm-empty-text">{text}</p>}
      {action}
    </div>
  );
}

// Accessible modal: focus moves in, Escape closes, page behind is inert to clicks.
export function Dialog({ title, onClose, children, footer, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    ref.current?.querySelector('input, textarea, button:not(.adm-dialog-x)')?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      prev?.focus?.();
    };
  }, [onClose]);

  return createPortal(
    <div className="adm-overlay" onMouseDown={onClose}>
      <div
        ref={ref}
        className={`adm-dialog ${wide ? 'is-wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header className="adm-dialog-head">
          <h2>{title}</h2>
          <button type="button" className="adm-icon-btn adm-dialog-x" onClick={onClose} aria-label="Yopish"><X size={18} /></button>
        </header>
        <div className="adm-dialog-body">{children}</div>
        {footer && <footer className="adm-dialog-foot">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}

export function ConfirmDialog({ title, text, confirmLabel, danger, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    await onConfirm();
    setBusy(false);
    onClose();
  };
  return (
    <Dialog
      title={title}
      onClose={onClose}
      footer={(
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Bekor qilish</button>
          <button type="button" className={`btn ${danger ? 'btn-accent' : 'btn-primary'}`} onClick={run} disabled={busy}>{confirmLabel}</button>
        </>
      )}
    >
      <p className="adm-dialog-text">{text}</p>
    </Dialog>
  );
}

export function SearchField({ value, onChange, placeholder }) {
  return (
    <input
      type="search"
      className="form-input adm-search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={placeholder}
    />
  );
}

// Segmented filter with counts, used above each list.
export function Segments({ options, value, onChange, label }) {
  return (
    <div className="adm-segments" role="tablist" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          className={`adm-segment ${value === o.value ? 'is-on' : ''}`}
          onClick={() => onChange(o.value)}
        >
          {o.label}
          {o.count !== undefined && <span className="adm-segment-count">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}
