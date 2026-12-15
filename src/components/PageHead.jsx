import './PageHead.css';

/**
 * The head of every inner page: plaster ground, the title set large and
 * left-aligned, one plain line under it, optional controls at the right
 * (search, sorting), and the abr seam closing it off — the same devices as
 * the home page, so all pages read as one house.
 *
 * @param {{ title: React.ReactNode, lead?: React.ReactNode, aside?: React.ReactNode,
 *           crumbs?: React.ReactNode, className?: string }} props
 */
export default function PageHead({ title, lead, aside, crumbs, className = '' }) {
  return (
    <header className={`page-head ${className}`}>
      <div className="container">
        {crumbs && <nav className="page-head-crumbs" aria-label="Sahifa yo'li">{crumbs}</nav>}
        <div className="page-head-inner">
          <div className="page-head-copy">
            <h1>{title}</h1>
            {lead && <p className="page-head-lead">{lead}</p>}
          </div>
          {aside && <div className="page-head-aside">{aside}</div>}
        </div>
      </div>
      <div className="abr-band" aria-hidden="true" />
    </header>
  );
}
