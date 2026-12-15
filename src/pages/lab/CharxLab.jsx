import { Link } from 'react-router-dom';
import CharxHero from '../../components/charx/CharxHero';

/** The «Charx» hero on its own, for trying changes without the rest of the home page. */
export default function CharxLab() {
  return (
    <div className="page-with-header">
      <CharxHero />
      <section className="section">
        <div className="container">
          <p style={{ color: 'var(--text-secondary)', marginBottom: 12 }}>«Charx» sinov sahifasi: bosh sahifadagi hero shu komponent.</p>
          <Link to="/" className="hm-head-link">Bosh sahifaga qaytish</Link>
        </div>
      </section>
    </div>
  );
}
