import { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { Grid3X3, List, SlidersHorizontal, X, Search, RotateCcw } from 'lucide-react';
import { API_URL, toCategoryId, findCategory } from '../data/constants';
import { useUIStore } from '../store/useStore';
import ProductCard from '../components/ProductCard';
import ProductFilters from '../components/ProductFilters';
import { priceBands } from '../data/priceBands';
import Modal from '../components/Modal';
import PageHead from '../components/PageHead';
import { ProductCardSkeleton } from '../components/Skeletons';
import { useFlipLayout } from '../motion/useFlipLayout';
import './Products.css';

const fmtShort = (n) => (n >= 1_000_000 ? `${+(n / 1_000_000).toFixed(1)} mln` : `${Math.round(n / 1000)} ming`);

export default function ProductsPage() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [view, setView] = useState('grid');
  const [sheetOpen, setSheetOpen] = useState(false);
  const resultsRef = useRef(null);
  const captureLayout = useFlipLayout(resultsRef, '.product-card');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [allProducts, setAllProducts] = useState([]);
  const setProductsLoaded = useUIStore((s) => s.setProductsLoaded);

  const category = toCategoryId(params.get('category') || '');
  const region = params.get('region') || '';
  const sort = params.get('sort') || 'newest';
  const q = params.get('q') || '';
  const minPrice = Number(params.get('minPrice')) || 0;
  const maxPrice = Number(params.get('maxPrice')) || 0;
  const rating = Number(params.get('rating')) || 0;

  const update = (changes, replace = false) => {
    const next = new URLSearchParams(params);
    for (const [key, val] of Object.entries(changes)) {
      if (val) next.set(key, String(val)); else next.delete(key);
    }
    captureLayout();
    setParams(next, { replace });
  };
  // Local copy of the search box so typing does not push a history entry per key.
  const [qInput, setQInput] = useState(q);
  useEffect(() => { setQInput(q); }, [q]);
  useEffect(() => {
    if (qInput === q) return undefined;
    const id = setTimeout(() => update({ q: qInput.trim() }, true), 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qInput]);

  const load = () => {
    setIsLoading(true);
    setLoadError(false);
    axios.get(`${API_URL}/products`)
      .then((res) => setAllProducts(Array.isArray(res.data) ? res.data : []))
      .catch(() => setLoadError(true))
      .finally(() => { setIsLoading(false); setProductsLoaded(true); });
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, []);

  const set = (key, val) => update({ [key]: val });
  const setPrice = (min, max) => update({ minPrice: min || '', maxPrice: max || '' });
  const clearAll = () => { captureLayout(); setParams(sort !== 'newest' ? { sort } : {}); setQInput(''); };

  // Everything except the facet being counted, so counts show what a click would give.
  const matches = (p, skip) => {
    const needle = q.toLowerCase();
    if (needle && ![p.title, p.material, p.category, findCategory(p.category)?.label, p.craftsman?.name, p.craftsman?.shopName]
      .some((v) => (v || '').toLowerCase().includes(needle))) return false;
    if (skip !== 'category' && category && toCategoryId(p.category) !== category) return false;
    if (skip !== 'region' && region && p.craftsman?.region !== region) return false;
    const price = Number(p.price) || 0;
    if (minPrice && price < minPrice) return false;
    if (maxPrice && price > maxPrice) return false;
    if (rating && !(Number(p.rating) >= rating && p.reviewCount > 0)) return false;
    return true;
  };

  const filtered = useMemo(() => {
    const list = allProducts.filter((p) => matches(p));
    const time = (p) => new Date(p.createdAt || 0).getTime();
    switch (sort) {
      case 'price_asc': list.sort((a, b) => a.price - b.price); break;
      case 'price_desc': list.sort((a, b) => b.price - a.price); break;
      case 'rating': list.sort((a, b) => (b.reviewCount > 0) - (a.reviewCount > 0) || b.rating - a.rating); break;
      case 'popular': list.sort((a, b) => (b.sold || 0) - (a.sold || 0)); break;
      default: list.sort((a, b) => time(b) - time(a));
    }
    // Sold-out items stay visible but sink to the end.
    return list.sort((a, b) => (a.inStock === 0) - (b.inStock === 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allProducts, q, category, region, sort, minPrice, maxPrice, rating]);

  const counts = useMemo(() => {
    const categories = {};
    const regions = {};
    let total = 0;
    for (const p of allProducts) {
      if (matches(p, 'category')) {
        total += 1;
        const id = toCategoryId(p.category);
        categories[id] = (categories[id] || 0) + 1;
      }
      if (matches(p, 'region') && p.craftsman?.region) regions[p.craftsman.region] = (regions[p.craftsman.region] || 0) + 1;
    }
    return { categories, regions, total };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allProducts, q, category, region, minPrice, maxPrice, rating]);

  const bands = useMemo(() => priceBands(allProducts.map((p) => Number(p.price) || 0)), [allProducts]);
  const hasRatings = allProducts.some((p) => p.reviewCount > 0);

  const catObj = findCategory(category);
  const priceLabel = minPrice && maxPrice ? `${fmtShort(minPrice)} – ${fmtShort(maxPrice)}` : minPrice ? `${fmtShort(minPrice)} dan` : maxPrice ? `${fmtShort(maxPrice)}gacha` : '';
  const chips = [
    q && { key: 'q', label: `«${q}»`, clear: () => { setQInput(''); set('q', ''); } },
    catObj && { key: 'category', label: t(`categories_data.${catObj.id}.label`, { defaultValue: i18n.language === 'ru' ? catObj.labelRu : catObj.label }), clear: () => set('category', '') },
    region && { key: 'region', label: region, clear: () => set('region', '') },
    priceLabel && { key: 'price', label: priceLabel, clear: () => setPrice(0, 0) },
    rating && { key: 'rating', label: `${rating}★ va yuqori`, clear: () => set('rating', '') },
  ].filter(Boolean);

  const filters = (
    <ProductFilters
      values={{ category, region, minPrice, maxPrice, rating }}
      set={set}
      setPrice={setPrice}
      counts={counts}
      bands={bands}
      hasRatings={hasRatings}
    />
  );

  const changeView = (v) => { if (v !== view) { captureLayout(); setView(v); } };

  return (
    <div className="products-page page-with-header">
      <PageHead
        title={catObj ? t(`categories_data.${catObj.id}.label`, { defaultValue: catObj.label }) : t('products_page.title')}
        lead={<span aria-live="polite">{isLoading ? '\u00a0' : t('products_page.results_count', { count: filtered.length })}</span>}
        aside={(
          <label className="pph-search">
            <Search size={16} aria-hidden="true" />
            <span className="sr-only">{t('nav.search')}</span>
            <input
              className="pph-search-input"
              type="search"
              placeholder={t('products_page.search_placeholder', { defaultValue: 'Nomi, material yoki usta' })}
              value={qInput}
              onChange={(e) => setQInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') update({ q: qInput.trim() }); }}
            />
          </label>
        )}
      />

      <div className="container products-layout">
        <aside className="filters-sidebar" aria-label={t('products_page.filters', { defaultValue: 'Filtrlar' })}>
          <div className="filters-header">
            <h2>{t('products_page.filters', { defaultValue: 'Filtrlar' })}</h2>
            {chips.length > 0 && <button type="button" className="clear-filters" onClick={clearAll}>{t('products_page.clear_filters')}</button>}
          </div>
          {filters}
        </aside>

        <main className="products-main">
          <div className="products-toolbar">
            <button type="button" className="btn btn-outline btn-sm mobile-filter-btn" onClick={() => setSheetOpen(true)} aria-haspopup="dialog">
              <SlidersHorizontal size={15} /> {t('products_page.filters', { defaultValue: 'Filtrlar' })}
              {chips.length > 0 && <span className="mf-count">{chips.length}</span>}
            </button>

            {chips.length > 0 && (
              <ul className="filter-chips" aria-label="Tanlangan filtrlar">
                {chips.map((c) => (
                  <li key={c.key}>
                    <button type="button" className="filter-chip" onClick={c.clear} aria-label={`${c.label} filtrini olib tashlash`}>
                      {c.label} <X size={13} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="toolbar-right">
              <label className="sr-only" htmlFor="sort-select">Saralash</label>
              <select id="sort-select" className="form-input sort-select" value={sort} onChange={(e) => set('sort', e.target.value === 'newest' ? '' : e.target.value)}>
                <option value="newest">{t('products_page.sort_newest')}</option>
                <option value="popular">{t('products_page.sort_popular')}</option>
                <option value="price_asc">{t('products_page.sort_cheapest')}</option>
                <option value="price_desc">{t('products_page.sort_expensive')}</option>
                {hasRatings && <option value="rating">{t('products_page.sort_rating', { defaultValue: 'Reyting bo‘yicha' })}</option>}
              </select>
              <div className="view-toggle" role="group" aria-label="Ko'rinish">
                <button type="button" className={`view-btn ${view === 'grid' ? 'active' : ''}`} aria-pressed={view === 'grid'} aria-label="Katak ko'rinish" onClick={() => changeView('grid')}><Grid3X3 size={16} /></button>
                <button type="button" className={`view-btn ${view === 'list' ? 'active' : ''}`} aria-pressed={view === 'list'} aria-label="Ro'yxat ko'rinish" onClick={() => changeView('list')}><List size={16} /></button>
              </div>
            </div>
          </div>

          {isLoading ? (
            <div className={view === 'grid' ? 'products-grid' : 'products-list'}>
              {[1, 2, 3, 4, 5, 6].map((i) => <ProductCardSkeleton key={i} viewMode={view} />)}
            </div>
          ) : loadError ? (
            <div className="no-results">
              <h3>Mahsulotlar yuklanmadi</h3>
              <p>Server javob bermadi. Internet aloqasini tekshirib, qayta urinib ko'ring.</p>
              <button type="button" className="btn btn-primary" onClick={load}><RotateCcw size={15} /> Qayta yuklash</button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="no-results">
              <span className="no-results-icon-wrap"><Search size={30} strokeWidth={1.5} /></span>
              <h3>{t('products_page.no_results')}</h3>
              <p>{chips.length ? "Bir-ikkita filtrni olib tashlab ko'ring." : t('products_page.no_results_desc')}</p>
              {chips.length > 0 && <button type="button" className="btn btn-primary" onClick={clearAll}>{t('products_page.clear_filters')}</button>}
            </div>
          ) : (
            <div ref={resultsRef} className={view === 'grid' ? 'products-grid' : 'products-list'}>
              {filtered.map((p) => <ProductCard key={p._id || p.id} product={p} viewMode={view} />)}
            </div>
          )}
        </main>
      </div>

      {sheetOpen && (
        <Modal
          title={t('products_page.filters', { defaultValue: 'Filtrlar' })}
          onClose={() => setSheetOpen(false)}
          className="filters-sheet"
          focusFirstField={false}
          footer={(
            <>
              {chips.length > 0 && <button type="button" className="btn btn-ghost" onClick={clearAll}>{t('products_page.clear_filters')}</button>}
              <button type="button" className="btn btn-primary" onClick={() => setSheetOpen(false)}>
                Ko'rsatish ({filtered.length})
              </button>
            </>
          )}
        >
          {filters}
        </Modal>
      )}
    </div>
  );
}
