import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Heart, ArrowRight } from 'lucide-react';
import { useWishlistStore } from '../store/useStore';
import ProductCard from '../components/ProductCard';
import './Wishlist.css';

export default function WishlistPage() {
  const { t } = useTranslation();
  const { items } = useWishlistStore();

  return (
    <div className="wishlist-page page-with-header">
      <div className="container wl-wrap">
        <header className="wl-head">
          <h1>{t('wishlist_page.title', { defaultValue: 'Sevimlilar' })}</h1>
          {items.length > 0 && (
            <p>{t('wishlist_page.count', { count: items.length, defaultValue: '{{count}} ta mahsulot' })}</p>
          )}
        </header>

        {items.length === 0 ? (
          <div className="wl-empty">
            <Heart size={44} strokeWidth={1.5} aria-hidden="true" />
            <h2>{t('wishlist_page.empty_title', { defaultValue: "Hozircha sevimlilar yo'q" })}</h2>
            <p>{t('wishlist_page.empty_text', { defaultValue: "Mahsulot kartasidagi yurakchani bosing — u shu yerda saqlanadi va keyin tezda topasiz." })}</p>
            <Link to="/products" className="btn btn-primary">
              {t('wishlist_page.browse', { defaultValue: "Katalogni ko'rish" })} <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <div className="products-grid">
            {items.map((p) => <ProductCard key={p._id || p.id} product={p} />)}
          </div>
        )}
      </div>
    </div>
  );
}
