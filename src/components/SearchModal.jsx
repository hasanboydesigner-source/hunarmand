import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { Search, X, TrendingUp, Clock, ArrowRight, Camera, ArrowLeft, ImageUp, RotateCcw } from 'lucide-react';
import { useUIStore } from '../store/useStore';
import { CATEGORIES, API_URL, formatPrice, findCategory } from '../data/constants';
import CategoryIcon from './CategoryIcon';
import './SearchModal.css';

// Catalogue snapshot for instant suggestions, fetched once per page load.
let catalogue = null;
const loadCatalogue = () => {
  if (!catalogue) {
    catalogue = axios.get(`${API_URL}/products`).then((r) => (Array.isArray(r.data) ? r.data : [])).catch(() => { catalogue = null; return []; });
  }
  return catalogue;
};

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE = 6 * 1024 * 1024;

const readRecent = () => {
  try { return JSON.parse(localStorage.getItem('search-recent') || '[]'); } catch { return []; }
};

const catLabel = (value, lang) => {
  const c = findCategory(value);
  if (!c) return value || '';
  return lang === 'ru' ? c.labelRu : lang === 'en' ? c.labelEn || c.label : c.label;
};

export default function SearchModal() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const { searchOpen, closeSearch } = useUIStore();
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [products, setProducts] = useState([]);
  const [recent, setRecent] = useState(readRecent);
  // visual: null | { preview, status: 'loading' | 'done' | 'error', description, results, error, file }
  const [visual, setVisual] = useState(null);
  const [dragging, setDragging] = useState(false);

  // Reset and focus every time the modal opens; lock page scroll behind it.
  useEffect(() => {
    if (!searchOpen) return undefined;
    setQuery('');
    setResults([]);
    setVisual(null);
    loadCatalogue().then(setProducts);
    const id = setTimeout(() => inputRef.current?.focus(), 60);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') closeSearch(); };
    document.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(id);
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [searchOpen, closeSearch]);

  // Free the preview blob when it is replaced or the modal closes.
  useEffect(() => () => { if (visual?.preview) URL.revokeObjectURL(visual.preview); }, [visual?.preview]);

  // Instant text suggestions from the cached catalogue.
  useEffect(() => {
    const q = query.trim().toLowerCase();
    if (!q || visual) { setResults([]); return; }
    setResults(products.filter((p) =>
      [p.title, p.category, catLabel(p.category, lang), p.material, p.craftsman?.name, p.craftsman?.shopName]
        .some((v) => (v || '').toLowerCase().includes(q))).slice(0, 6));
  }, [query, products, visual, lang]);

  const popular = useMemo(
    () => [...products].sort((a, b) => (b.sold || 0) - (a.sold || 0)).slice(0, 5).map((p) => p.title),
    [products],
  );

  const craftsWithItems = useMemo(() => {
    const have = new Set(products.map((p) => findCategory(p.category)?.id).filter(Boolean));
    return have.size ? CATEGORIES.filter((c) => have.has(c.id)) : CATEGORIES;
  }, [products]);

  if (!searchOpen) return null;

  const go = (path) => { closeSearch(); navigate(path); };

  const submitText = (term = query) => {
    const value = term.trim();
    if (!value) return;
    const updated = [value, ...recent.filter((r) => r !== value)].slice(0, 5);
    setRecent(updated);
    localStorage.setItem('search-recent', JSON.stringify(updated));
    go(`/products?q=${encodeURIComponent(value)}`);
  };

  const clearRecent = () => { setRecent([]); localStorage.removeItem('search-recent'); };

  const runVisual = async (file) => {
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) {
      setVisual({ preview: null, status: 'error', error: t('search_modal.err_type', { defaultValue: 'JPG, PNG yoki WEBP formatidagi rasm yuklang.' }) });
      return;
    }
    if (file.size > MAX_IMAGE) {
      setVisual({ preview: null, status: 'error', error: t('search_modal.err_size', { defaultValue: "Rasm 6 MB dan katta bo'lmasin." }) });
      return;
    }
    setQuery('');
    setVisual({ preview: URL.createObjectURL(file), status: 'loading', file });
    try {
      const form = new FormData();
      form.append('image', file);
      const { data } = await axios.post(`${API_URL}/search/visual`, form, { silent: true });
      const list = Array.isArray(data) ? data : data?.results || [];
      setVisual((v) => v && ({ ...v, status: 'done', results: list, description: data?.description || '' }));
    } catch (err) {
      const msg = err.response?.data?.message || t('search_modal.err_network', { defaultValue: "Serverga ulanib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring." });
      setVisual((v) => v && ({ ...v, status: 'error', error: msg }));
    }
  };

  const onFile = (e) => { runVisual(e.target.files?.[0]); e.target.value = ''; };
  const onDrop = (e) => { e.preventDefault(); setDragging(false); runVisual(e.dataTransfer.files?.[0]); };
  const onPaste = (e) => {
    const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith('image/'));
    if (item) { e.preventDefault(); runVisual(item.getAsFile()); }
  };
  const resetVisual = () => { setVisual(null); setTimeout(() => inputRef.current?.focus(), 0); };

  const renderResults = (items) => (
    <ul className="search-results">
      {items.map((p) => (
        <li key={p._id || p.id}>
          <button type="button" className="search-result-item" onClick={() => go(`/products/${p._id || p.id}`)}>
            <img src={p.image} alt="" className="search-result-img" loading="lazy" />
            <span className="search-result-info">
              <span className="search-result-title">{p.title}</span>
              <span className="search-result-meta">
                {[p.craftsman?.shopName || p.craftsman?.name, catLabel(p.category, lang)].filter(Boolean).join(', ')}
              </span>
            </span>
            {p.price != null && <span className="search-result-price">{formatPrice(p.price)}</span>}
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="search-overlay" onClick={closeSearch}>
      <div
        className={`search-modal ${dragging ? 'is-dragging' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={t('search_modal.title', { defaultValue: 'Qidirish' })}
        onClick={(e) => e.stopPropagation()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false); }}
        onDrop={onDrop}
        onPaste={onPaste}
      >
        <div className="search-input-wrap">
          <button type="button" className="search-back-btn" onClick={closeSearch} aria-label={t('search_modal.close', { defaultValue: 'Yopish' })}>
            <ArrowLeft size={22} />
          </button>
          <Search size={20} className="search-icon" aria-hidden="true" />
          <input
            ref={inputRef}
            id="global-search-input"
            className="search-input"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            placeholder={t('search_modal.placeholder', { defaultValue: 'Mahsulot, usta yoki hunar turi' })}
            value={query}
            onChange={(e) => { setQuery(e.target.value); if (visual) setVisual(null); }}
            onKeyDown={(e) => e.key === 'Enter' && submitText()}
          />
          {query && (
            <button type="button" className="search-clear" onClick={() => { setQuery(''); inputRef.current?.focus(); }} aria-label={t('search_modal.clear', { defaultValue: 'Tozalash' })}>
              <X size={16} />
            </button>
          )}
          <button
            type="button"
            className="search-camera-btn"
            onClick={() => fileInputRef.current?.click()}
            aria-label={t('search_modal.by_photo', { defaultValue: "Rasm bo'yicha qidirish" })}
            title={t('search_modal.by_photo', { defaultValue: "Rasm bo'yicha qidirish" })}
          >
            <Camera size={18} />
          </button>
          <input type="file" ref={fileInputRef} onChange={onFile} accept={IMAGE_TYPES.join(',')} hidden />
          <button type="button" className="search-close" onClick={closeSearch} aria-label={t('search_modal.close', { defaultValue: 'Yopish' })}>
            <X size={20} />
          </button>
        </div>

        <div className="search-body" aria-live="polite">
          {dragging && (
            <div className="search-dropzone">
              <ImageUp size={32} />
              <p>{t('search_modal.drop', { defaultValue: "Rasmni shu yerga tashlang — o'xshash buyumlarni topamiz" })}</p>
            </div>
          )}

          {/* ── Photo search ── */}
          {visual && !dragging && (
            <div className="search-section visual-section">
              <div className="visual-head">
                {visual.preview && <img src={visual.preview} alt="" className="visual-thumb" />}
                <div className="visual-head-text">
                  {visual.status === 'loading' && (
                    <>
                      <p className="visual-title">{t('search_modal.analyzing', { defaultValue: "Rasm ko'rib chiqilmoqda…" })}</p>
                      <p className="visual-sub">{t('search_modal.analyzing_sub', { defaultValue: "Buyum turi, material va naqshiga qarab o'xshashlarini qidiryapmiz." })}</p>
                    </>
                  )}
                  {visual.status === 'done' && (
                    <>
                      <p className="visual-title">
                        {visual.results.length
                          ? t('search_modal.found', { count: visual.results.length, defaultValue: "{{count}} ta o'xshash buyum topildi" })
                          : t('search_modal.not_found', { defaultValue: "O'xshash buyum topilmadi" })}
                      </p>
                      {visual.description && <p className="visual-sub">{visual.description}</p>}
                    </>
                  )}
                  {visual.status === 'error' && (
                    <>
                      <p className="visual-title visual-title--error">{t('search_modal.failed', { defaultValue: "Rasm bo'yicha qidirib bo'lmadi" })}</p>
                      <p className="visual-sub">{visual.error}</p>
                    </>
                  )}
                </div>
              </div>

              {visual.status === 'loading' && <div className="visual-progress" role="progressbar" aria-label={t('search_modal.analyzing', { defaultValue: "Rasm ko'rib chiqilmoqda…" })} />}

              {visual.status === 'done' && visual.results.length > 0 && renderResults(visual.results)}

              {visual.status !== 'loading' && (
                <div className="visual-actions">
                  {visual.status === 'error' && visual.file && (
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => runVisual(visual.file)}>
                      <RotateCcw size={14} /> {t('search_modal.retry', { defaultValue: 'Qayta urinish' })}
                    </button>
                  )}
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => fileInputRef.current?.click()}>
                    <Camera size={14} /> {t('search_modal.another_photo', { defaultValue: 'Boshqa rasm yuklash' })}
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={resetVisual}>
                    {t('search_modal.search_by_text', { defaultValue: "So'z bilan qidirish" })}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ── Text suggestions ── */}
          {!visual && !dragging && query.trim() && (
            results.length > 0 ? (
              <div className="search-section">
                <p className="search-section-title">{t('search_modal.products', { defaultValue: 'Mahsulotlar' })}</p>
                {renderResults(results)}
                <button type="button" className="search-see-all" onClick={() => submitText()}>
                  {t('search_modal.see_all', { query: query.trim(), defaultValue: '«{{query}}» bo‘yicha barcha natijalar' })} <ArrowRight size={14} />
                </button>
              </div>
            ) : (
              <div className="search-empty">
                <p>{t('search_modal.empty', { query: query.trim(), defaultValue: '«{{query}}» bo‘yicha hech narsa topilmadi' })}</p>
                <span>{t('search_modal.empty_hint', { defaultValue: "Boshqa so'z bilan yoki rasm yuklab qidirib ko'ring." })}</span>
              </div>
            )
          )}

          {/* ── Idle state ── */}
          {!visual && !dragging && !query.trim() && (
            <>
              <button type="button" className="search-photo-cta" onClick={() => fileInputRef.current?.click()}>
                <span className="search-photo-cta-icon"><Camera size={20} /></span>
                <span>
                  <strong>{t('search_modal.by_photo', { defaultValue: "Rasm bo'yicha qidirish" })}</strong>
                  <span>{t('search_modal.by_photo_hint', { defaultValue: "Buyum rasmini yuklang, tashlang yoki joylashtiring (Ctrl+V) — o'xshashlarini topamiz." })}</span>
                </span>
              </button>

              {recent.length > 0 && (
                <div className="search-section">
                  <div className="search-section-header">
                    <p className="search-section-title"><Clock size={14} /> {t('search_modal.recent', { defaultValue: "So'nggi qidiruvlar" })}</p>
                    <button type="button" className="search-clear-btn" onClick={clearRecent}>{t('search_modal.clear', { defaultValue: 'Tozalash' })}</button>
                  </div>
                  <div className="search-chips">
                    {recent.map((r) => <button type="button" key={r} className="search-chip" onClick={() => submitText(r)}>{r}</button>)}
                  </div>
                </div>
              )}

              {popular.length > 0 && (
                <div className="search-section">
                  <p className="search-section-title"><TrendingUp size={14} /> {t('search_modal.popular', { defaultValue: "Ko'p sotilayotganlar" })}</p>
                  <div className="search-chips">
                    {popular.map((title) => <button type="button" key={title} className="search-chip chip-trending" onClick={() => submitText(title)}>{title}</button>)}
                  </div>
                </div>
              )}

              <div className="search-section">
                <p className="search-section-title">{t('search_modal.crafts', { defaultValue: 'Hunar turlari' })}</p>
                <div className="search-categories">
                  {craftsWithItems.map((c) => (
                    <button type="button" key={c.id} className="search-cat-item" onClick={() => go(`/products?category=${c.id}`)}>
                      <span className="cat-icon"><CategoryIcon name={c.icon} size={20} /></span>
                      <span>{catLabel(c.id, lang)}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
