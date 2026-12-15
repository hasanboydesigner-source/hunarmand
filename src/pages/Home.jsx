import { Link } from 'react-router-dom';
import { useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { ArrowRight, MapPin, BadgeCheck } from 'lucide-react';
import { CATEGORIES, API_URL, toCategoryId } from '../data/constants';
import { useUIStore } from '../store/useStore';
import ProductCard from '../components/ProductCard';
import CategoryIcon from '../components/CategoryIcon';
import { ProductCardSkeleton } from '../components/Skeletons';
import { gsap } from '../motion/gsap';
import { useScrollScene } from '../motion/scroll';
import CharxHero from '../components/charx/CharxHero';
import './Home.css';

// Each craft gets one of the palette's four glazes, in a fixed rotation.
const GLAZES = ['var(--lojuvard)', 'var(--firuza)', 'var(--anor)', 'var(--zar)'];

const craftLabel = (cat, lang) => (lang === 'ru' ? cat.labelRu : lang === 'en' ? cat.labelEn || cat.label : cat.label);

export default function HomePage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const setProductsLoaded = useUIStore((s) => s.setProductsLoaded);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [craftsmen, setCraftsmen] = useState([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.all([
      axios.get(`${API_URL}/products`),
      axios.get(`${API_URL}/auth/craftsmen`),
    ])
      .then(([p, c]) => {
        if (!alive) return;
        setProducts(Array.isArray(p.data) ? p.data : []);
        setCraftsmen(Array.isArray(c.data) ? c.data : []);
      })
      .catch(() => alive && setFailed(true))
      .finally(() => {
        if (!alive) return;
        setLoading(false);
        setProductsLoaded(true);
      });
    return () => { alive = false; };
  }, [setProductsLoaded]);

  const inStock = useMemo(() => products.filter((p) => p.inStock > 0), [products]);

  // Devices without 3D see a photograph: the catalogue's own ceramics if it has any.
  const heroPhoto = useMemo(
    () => inStock.find((p) => p.image && toCategoryId(p.category) === 'keramika')?.image,
    [inStock],
  );

  const featured = useMemo(() => {
    const reviewed = inStock.filter((p) => p.reviewCount > 0).sort((a, b) => b.rating - a.rating || b.sold - a.sold);
    const rest = inStock.filter((p) => !(p.reviewCount > 0));
    return [...reviewed, ...rest].slice(0, 8);
  }, [inStock]);

  const countsByCraft = useMemo(() => {
    const map = {};
    for (const p of products) { const id = toCategoryId(p.category); map[id] = (map[id] || 0) + 1; }
    return map;
  }, [products]);

  const makers = useMemo(() => {
    const byMaker = {};
    for (const p of products) {
      const id = typeof p.craftsman === 'object' ? p.craftsman?._id : p.craftsman;
      if (!id) continue;
      byMaker[id] = byMaker[id] || { count: 0, cover: p.image, sold: 0 };
      byMaker[id].count += 1;
      byMaker[id].sold += p.sold || 0;
    }
    return craftsmen
      .filter((c) => byMaker[c._id])
      .map((c) => ({ ...c, ...byMaker[c._id] }))
      .sort((a, b) => Number(b.isVerified) - Number(a.isVerified) || b.sold - a.sold)
      .slice(0, 6);
  }, [craftsmen, products]);

  const steps = [1, 2, 3, 4].map((n) => ({ title: t(`home2.step${n}_t`), text: t(`home2.step${n}_d`) }));
  // Buying is a real sequence, so its rules fill one after another as the
  // reader scrolls through it. Without motion the rules are simply full.
  const stepsRef = useRef(null);
  useScrollScene(() => {
    gsap.timeline({
      scrollTrigger: { trigger: stepsRef.current, start: 'top 75%', end: 'bottom 55%', scrub: 0.6 },
    }).fromTo('.hm-step', { '--fill': 0 }, { '--fill': 1, ease: 'none', stagger: 1, duration: 1 });
  }, { scope: stepsRef });

  return (
    <div className="home-page page-with-header">
      {/* ── Hero: «Charx», the visitor throws a ko'za ── */}
      <CharxHero
        photo={heroPhoto}
        hasCeramics={loading || failed || countsByCraft.keramika > 0}
        hasKnives={loading || failed || products.some((p) => /pichoq/i.test(p.title || ''))}
        hasDoppi={loading || failed || products.some((p) => /do.?ppi/i.test(p.title || ''))}
      />

      {/* ── Crafts ───────────────────────────────────── */}
      <section className="section hm-crafts">
        <div className="container">
          <header className="hm-head">
            <h2>{t('home2.crafts_title')}</h2>
            <Link to="/categories" className="hm-head-link">{t('home2.crafts_all')} <ArrowRight size={16} /></Link>
          </header>
          <ul className="hm-craft-row">
            {CATEGORIES.map((cat, i) => (
              <li key={cat.id}>
                <Link to={`/products?category=${cat.id}`} className="hm-craft" style={{ '--glaze': GLAZES[i % GLAZES.length] }}>
                  <span className="hm-craft-arch ravoq"><CategoryIcon name={cat.icon} size={30} /></span>
                  <span className="hm-craft-name">{craftLabel(cat, lang)}</span>
                  <span className="hm-craft-count">
                    {countsByCraft[cat.id] ? t('home2.items_count', { count: countsByCraft[cat.id] }) : t('home2.coming_soon')}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Featured products ────────────────────────── */}
      <section className="section hm-featured">
        <div className="container">
          <header className="hm-head">
            <h2>{t('home2.featured_title')}</h2>
            <Link to="/products" className="hm-head-link">{t('home2.featured_all')} <ArrowRight size={16} /></Link>
          </header>

          {loading ? (
            <div className="products-grid">{[1, 2, 3, 4].map((i) => <ProductCardSkeleton key={i} />)}</div>
          ) : failed ? (
            <div className="hm-empty">
              <p>{t('home2.load_error')}</p>
              <button type="button" className="btn btn-outline" onClick={() => window.location.reload()}>{t('home2.retry')}</button>
            </div>
          ) : featured.length === 0 ? (
            <div className="hm-empty">
              <p>{t('home2.empty_catalog')}</p>
              <Link to="/auth/register?role=craftsman" className="btn btn-primary">{t('home2.join_cta')}</Link>
            </div>
          ) : (
            <div className="products-grid">
              {featured.map((p) => <ProductCard key={p._id} product={p} />)}
            </div>
          )}
        </div>
      </section>

      {/* ── Makers ───────────────────────────────────── */}
      {makers.length > 0 && (
        <section className="section hm-makers">
          <div className="container">
            <header className="hm-head">
              <h2>{t('home2.makers_title')}</h2>
              <Link to="/craftsmen" className="hm-head-link">{t('home2.makers_all')} <ArrowRight size={16} /></Link>
            </header>
            <ul className="hm-maker-list">
              {makers.map((m) => {
                const cat = CATEGORIES.find((c) => c.id === toCategoryId(m.specialty || m.category));
                return (
                  <li key={m._id}>
                    <Link to={`/craftsmen/${m._id}`} className="hm-maker">
                      <span className="hm-maker-cover ravoq"><img src={m.cover} alt="" loading="lazy" /></span>
                      <span className="hm-maker-body">
                        <span className="hm-maker-name">
                          {m.shopName || m.name}
                          {m.isVerified && <BadgeCheck size={17} className="hm-verified" aria-label={t('home.verified')} />}
                        </span>
                        <span className="hm-maker-meta">
                          {cat && <span>{craftLabel(cat, lang)}</span>}
                          {m.region && <span><MapPin size={13} /> {m.region}</span>}
                        </span>
                        <span className="hm-maker-count">{t('home2.items_count', { count: m.count })}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      {/* ── How buying works: a real sequence, so it is numbered ── */}
      <section className="section hm-steps">
        <div className="container">
          <h2 className="hm-steps-title">{t('home2.steps_title')}</h2>
          <ol className="hm-step-list" ref={stepsRef}>
            {steps.map((s) => (
              <li key={s.title} className="hm-step">
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Become a maker ───────────────────────────── */}
      <section className="hm-join">
        <div className="container hm-join-inner">
          <div>
            <h2>{t('home2.join_title')}</h2>
            <p>{t('home2.join_text')}</p>
          </div>
          <Link to="/auth/register?role=craftsman" className="btn btn-lg hm-join-btn">{t('home2.join_cta')}</Link>
        </div>
      </section>
    </div>
  );
}
