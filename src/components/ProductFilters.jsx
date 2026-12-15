import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Star } from 'lucide-react';
import { CATEGORIES } from '../data/constants';
import CategoryIcon from './CategoryIcon';
import './ProductFilters.css';

const fmt = (n) => new Intl.NumberFormat('uz-UZ').format(n);

function Group({ title, children, defaultOpen = true }) {
  return (
    <details className="pf-group" open={defaultOpen}>
      <summary>{title}</summary>
      <div className="pf-group-body">{children}</div>
    </details>
  );
}

function PriceInputs({ min, max, onApply }) {
  const [lo, setLo] = useState(min ? String(min) : '');
  const [hi, setHi] = useState(max ? String(max) : '');
  const apply = (e) => {
    e.preventDefault();
    let a = Number(lo) || 0;
    let b = Number(hi) || 0;
    if (a && b && a > b) [a, b] = [b, a];
    onApply(a, b);
  };
  return (
    <form className="pf-price" onSubmit={apply}>
      <label className="sr-only" htmlFor="pf-min">Eng kam narx</label>
      <input id="pf-min" className="form-input" type="number" inputMode="numeric" min="0" step="1000" placeholder="dan" value={lo} onChange={(e) => setLo(e.target.value)} />
      <span aria-hidden="true">–</span>
      <label className="sr-only" htmlFor="pf-max">Eng ko'p narx</label>
      <input id="pf-max" className="form-input" type="number" inputMode="numeric" min="0" step="1000" placeholder="gacha" value={hi} onChange={(e) => setHi(e.target.value)} />
      <button type="submit" className="btn btn-outline btn-sm">OK</button>
    </form>
  );
}

/**
 * Filter controls for the catalogue. Every change is written straight to the URL by `set`,
 * so results update immediately and the filtered page can be shared.
 */
export default function ProductFilters({ values, set, setPrice, counts, bands, hasRatings }) {
  const { t, i18n } = useTranslation();
  const { category, region, minPrice, maxPrice, rating } = values;
  const label = (c) => t(`categories_data.${c.id}.label`, { defaultValue: i18n.language === 'ru' ? c.labelRu : c.label });
  const regions = Object.entries(counts.regions).sort((a, b) => b[1] - a[1]);

  return (
    <div className="pf">
      <Group title={t('products_page.filter_category')}>
        <ul className="pf-list" role="radiogroup" aria-label={t('products_page.filter_category')}>
          <li>
            <label className={`pf-opt ${!category ? 'is-on' : ''}`}>
              <input type="radio" name="pf-cat" checked={!category} onChange={() => set('category', '')} />
              <span className="pf-opt-label">{t('products_page.all', { defaultValue: 'Hammasi' })}</span>
              <span className="pf-count">{counts.total}</span>
            </label>
          </li>
          {CATEGORIES.map((c) => {
            const n = counts.categories[c.id] || 0;
            return (
              <li key={c.id}>
                <label className={`pf-opt ${category === c.id ? 'is-on' : ''} ${n === 0 ? 'is-empty' : ''}`}>
                  <input type="radio" name="pf-cat" checked={category === c.id} onChange={() => set('category', c.id)} />
                  <CategoryIcon name={c.icon} size={14} />
                  <span className="pf-opt-label">{label(c)}</span>
                  <span className="pf-count">{n}</span>
                </label>
              </li>
            );
          })}
        </ul>
      </Group>

      <Group title={t('products_page.filter_price')}>
        {bands.length > 0 && (
          <ul className="pf-list" role="radiogroup" aria-label={t('products_page.filter_price')}>
            {bands.map((b) => {
              const on = minPrice === b.min && maxPrice === b.max && (b.min || b.max);
              return (
                <li key={b.label}>
                  <label className={`pf-opt ${on ? 'is-on' : ''}`}>
                    <input type="radio" name="pf-price" checked={Boolean(on)} onChange={() => setPrice(b.min, b.max)} />
                    <span className="pf-opt-label">{b.label}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
        <PriceInputs key={`${minPrice}-${maxPrice}`} min={minPrice} max={maxPrice} onApply={setPrice} />
        {(minPrice > 0 || maxPrice > 0) && (
          <p className="pf-note">{minPrice ? `${fmt(minPrice)} so'mdan ` : ''}{maxPrice ? `${fmt(maxPrice)} so'mgacha` : ''}</p>
        )}
      </Group>

      {regions.length > 0 && (
        <Group title={t('products_page.filter_region')}>
          <ul className="pf-list" role="radiogroup" aria-label={t('products_page.filter_region')}>
            <li>
              <label className={`pf-opt ${!region ? 'is-on' : ''}`}>
                <input type="radio" name="pf-region" checked={!region} onChange={() => set('region', '')} />
                <span className="pf-opt-label">{t('products_page.all_regions', { defaultValue: 'Barcha hududlar' })}</span>
              </label>
            </li>
            {regions.map(([r, n]) => (
              <li key={r}>
                <label className={`pf-opt ${region === r ? 'is-on' : ''}`}>
                  <input type="radio" name="pf-region" checked={region === r} onChange={() => set('region', r)} />
                  <span className="pf-opt-label">{r}</span>
                  <span className="pf-count">{n}</span>
                </label>
              </li>
            ))}
          </ul>
        </Group>
      )}

      {hasRatings && (
        <Group title={t('products_page.filter_rating')}>
          <ul className="pf-list" role="radiogroup" aria-label={t('products_page.filter_rating')}>
            {[0, 4, 3].map((r) => (
              <li key={r}>
                <label className={`pf-opt ${rating === r ? 'is-on' : ''}`}>
                  <input type="radio" name="pf-rating" checked={rating === r} onChange={() => set('rating', r ? String(r) : '')} />
                  {r ? (
                    <span className="pf-opt-label pf-stars" aria-label={`${r} va undan yuqori`}>
                      {[1, 2, 3, 4, 5].map((s) => <Star key={s} size={13} fill={s <= r ? 'var(--zar)' : 'none'} color="var(--zar)" />)}
                      <span>va yuqori</span>
                    </span>
                  ) : (
                    <span className="pf-opt-label">Har qanday</span>
                  )}
                </label>
              </li>
            ))}
          </ul>
        </Group>
      )}
    </div>
  );
}
