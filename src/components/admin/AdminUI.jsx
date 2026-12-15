import { useState } from 'react';
import Modal from '../Modal';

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

// Thin wrapper so admin screens share the site-wide dialog (focus trap, Escape, bottom sheet on phones).
export function Dialog({ title, onClose, children, footer, wide = false, description }) {
  return (
    <Modal title={title} description={description} onClose={onClose} footer={footer} size={wide ? 'lg' : 'md'}>
      {children}
    </Modal>
  );
}

export function ConfirmDialog({ title, text, confirmLabel, danger, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try { await onConfirm(); onClose(); } finally { setBusy(false); }
  };
  return (
    <Dialog
      title={title}
      onClose={onClose}
      footer={(
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>Bekor qilish</button>
          <button type="button" className={`btn ${danger ? 'btn-accent' : 'btn-primary'}`} onClick={run} disabled={busy} aria-busy={busy}>{busy ? 'Bajarilmoqda…' : confirmLabel}</button>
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
