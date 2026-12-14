// Wordmark: a keel arch with a single Rishton-blue drop, followed by the name in the display face.
export default function BrandMark({ compact = false, className = '' }) {
  return (
    <span className={`brand-mark ${className}`}>
      <svg viewBox="0 0 28 36" width="24" height="31" aria-hidden="true" focusable="false">
        <path d="M2 35V14C2 8 8 4.5 14 1c6 3.5 12 7 12 13v21" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M14 13c3 3.6 4.5 6.3 4.5 8.6a4.5 4.5 0 0 1-9 0c0-2.3 1.5-5 4.5-8.6z" fill="var(--lojuvard)" />
        <path d="M7 35h14" stroke="var(--anor)" strokeWidth="2.4" />
      </svg>
      {!compact && (
        <span className="brand-word">
          hunarmand
        </span>
      )}
    </span>
  );
}
