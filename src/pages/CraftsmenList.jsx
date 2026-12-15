import { Link } from 'react-router-dom';
import { useState, useMemo, useEffect } from 'react';
import { MOCK_CRAFTSMEN, CATEGORIES, REGIONS, API_URL, toCategoryId, findCategory } from '../data/constants';
import { Search, MapPin, Star, BadgeCheck } from 'lucide-react';
import CategoryIcon from '../components/CategoryIcon';
import PageHead from '../components/PageHead';
import { craftGlaze } from '../data/craft';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import './CraftsmenList.css';

export default function CraftsmenList() {
  const { t } = useTranslation();
  const [q, setQ] = useState('');
  const [region, setRegion] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [craftsmen, setCraftsmen] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [authRes, prodRes] = await Promise.all([
          axios.get(`${API_URL}/auth/craftsmen`),
          axios.get(`${API_URL}/products`).catch(() => ({ data: [] }))
        ]);

        const products = prodRes.data || [];

        if (authRes.data && authRes.data.length > 0) {
          const enriched = authRes.data.map(c => {
            const name = c.name || '';
            const specialty = c.specialty || c.category || '';
            
            const mock = MOCK_CRAFTSMEN?.find(mc => 
              mc.slug === c.slug ||
              mc.id === c.id ||
              mc.name?.toLowerCase() === name.toLowerCase() ||
              (specialty && mc.specialty?.toLowerCase() === specialty.toLowerCase())
            );

            const theirProducts = products.filter(p => {
              const cid = typeof p.craftsman === 'object' ? p.craftsman?._id : p.craftsman;
              return cid === c._id || cid === c.id || (typeof p.craftsman === 'object' && p.craftsman?.name === c.name);
            });
            const theirProduct = theirProducts[0];
            const totalProducts = theirProducts.length;
            const totalSales = theirProducts.reduce((acc, p) => acc + (p.sold || 0), 0);

            const coverImageFallback = specialty === 'keramika'
              ? 'https://holiday-golightly.com/wp-content/uploads/2023/08/DSC0207-1024x683.jpg'
              : specialty === 'gilam'
              ? 'https://central-asia.guide/wp-content/uploads/2024/12/Uzbek-carpet-veawing-1024x682.jpg'
              : specialty === 'zargarlik'
              ? 'https://api.society.uz/media/news/photo_2024-05-06_12-35-19_2.webp'
              : specialty === 'yogoch'
              ? 'https://minio.tbcbank.uz/web-tbcbank-uz-strapi-admin-cms/uploads/1-kokand.jpeg'
              : specialty === 'to\'qimachilik'
              ? 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=800&q=80'
              : specialty === 'naqqoshlik'
              ? 'https://www.advantour.com/img/uzbekistan/bukhara/ustoz-shogird-miniature-workshop3.jpg'
              : specialty === 'misgarlik'
              ? 'https://api.society.uz/media/news/BQ8A4028.webp'
              : 'https://images.unsplash.com/photo-1452860606245-08befc0ff44b?auto=format&fit=crop&q=80';

            return {
              ...c,
              coverImage: theirProduct?.image || c.coverImage || mock?.coverImage || coverImageFallback,
              rating: c.rating || 0,
              reviewCount: c.reviewCount || 0,
              totalSales: totalSales,
              yearsExp: c.yearsExp || 0,
              responseTime: c.responseTime || null,
              totalProducts: totalProducts,
              // A few of their own pieces stand for the workshop
              works: theirProducts.map((p) => p.image).filter(Boolean).slice(0, 3),
            };
          });
          setCraftsmen(enriched);
        } else {
          setCraftsmen(MOCK_CRAFTSMEN);
        }
      } catch (err) {
        console.error("API error:", err);
        setCraftsmen(MOCK_CRAFTSMEN);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const filtered = useMemo(() => {
    return craftsmen.filter((c) => {
      const needle = q.trim().toLowerCase();
      const matchQ = !needle ||
        [c.name, c.shopName, c.bio].some((v) => (v || '').toLowerCase().includes(needle));
      const matchRegion = region ? c.region === region : true;
      const matchSpec = specialty ? toCategoryId(c.specialty || c.category) === specialty : true;
      return matchQ && matchRegion && matchSpec;
    });
  }, [q, region, specialty, craftsmen]);

  const craftOf = (c) => toCategoryId(c.specialty || c.category);
  const craftName = (c) => t(`categories_data.${craftOf(c)}.label`, { defaultValue: findCategory(c.specialty || c.category)?.label || '' });

  return (
    <div className="craftsmen-list-page page-with-header">
      <PageHead title={t('craftsmen_page.title')} lead={t('craftsmen_page.subtitle')} />

      <div className="container clp-layout">
        <div className="clp-toolbar" role="search">
          <label className="clp-search">
            <Search size={17} aria-hidden="true" />
            <span className="visually-hidden">{t('craftsmen_page.search_placeholder')}</span>
            <input type="search" placeholder={t('craftsmen_page.search_placeholder')} value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <select className="form-input form-select" aria-label={t('craftsmen_page.all_regions')} value={region} onChange={(e) => setRegion(e.target.value)}>
            <option value="">{t('craftsmen_page.all_regions')}</option>
            {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <select className="form-input form-select" aria-label={t('craftsmen_page.all_specialties')} value={specialty} onChange={(e) => setSpecialty(e.target.value)}>
            <option value="">{t('craftsmen_page.all_specialties')}</option>
            {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{t(`categories_data.${c.id}.label`, { defaultValue: c.label })}</option>)}
          </select>
          {!loading && <p className="clp-count" aria-live="polite">{t('craftsmen_page.count', { count: filtered.length })}</p>}
        </div>

        {loading ? (
          <ul className="maker-grid" aria-busy="true">
            {Array.from({ length: 6 }).map((_, i) => <li key={i} className="maker maker--skeleton"><span className="maker-works" /><span className="sk-line sk-line--title" /><span className="sk-line" /></li>)}
          </ul>
        ) : filtered.length === 0 ? (
          <div className="clp-empty">
            <h2>{t('craftsmen_page.no_results')}</h2>
            <p>{t('craftsmen_page.no_results_desc')}</p>
            {(q || region || specialty) && (
              <button type="button" className="btn btn-outline" onClick={() => { setQ(''); setRegion(''); setSpecialty(''); }}>
                {t('products_page.clear_filters')}
              </button>
            )}
          </div>
        ) : (
          <ul className="maker-grid">
            {filtered.map((c) => {
              // Only the maker's own pieces; a stock photo would misrepresent the workshop
              const works = c.works || [];
              const facts = [
                c.totalProducts > 0 && t('home2.items_count', { count: c.totalProducts }),
                c.totalSales > 0 && t('craftsmen_page.sold_count', { count: c.totalSales, defaultValue: `${c.totalSales} ta sotilgan` }),
                c.yearsExp > 0 && t('craftsmen_page.years_count', { count: c.yearsExp, defaultValue: `${c.yearsExp} yil tajriba` }),
              ].filter(Boolean);
              return (
                <li key={c._id || c.id} style={{ '--glaze': craftGlaze(c.specialty || c.category) }}>
                  <Link to={`/craftsmen/${c.slug || c._id || c.id}`} className="maker">
                    <span className={`maker-works maker-works--${Math.max(1, Math.min(works.length, 3))}`}>
                      {works.length
                        ? works.slice(0, 3).map((src, i) => <img key={i} src={src} alt="" loading="lazy" />)
                        : <span className="maker-works-empty"><CategoryIcon name={findCategory(c.specialty || c.category)?.icon || 'GiChisel'} size={34} /></span>}
                    </span>
                    <span className="maker-name">
                      {c.shopName || c.name}
                      {c.isVerified && <BadgeCheck size={17} className="maker-verified" aria-label={t('craftsmen_page.verified')} />}
                    </span>
                    <span className="maker-where">
                      {craftName(c) && <span className="maker-craft"><CategoryIcon name={findCategory(c.specialty || c.category)?.icon} size={14} /> {craftName(c)}</span>}
                      {c.region && <span><MapPin size={13} aria-hidden="true" /> {c.region}</span>}
                      {c.reviewCount > 0 && <span><Star size={13} fill="currentColor" aria-hidden="true" className="maker-star" /> {Number(c.rating).toFixed(1)}</span>}
                    </span>
                    {c.bio && <span className="maker-bio">{c.bio}</span>}
                    {facts.length > 0 && (
                      <span className="maker-facts">{facts.map((f) => <span key={f}>{f}</span>)}</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
