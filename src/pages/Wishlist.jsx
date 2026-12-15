import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Heart } from 'lucide-react';
import { useWishlistStore } from '../store/useStore';
import ProductCard from '../components/ProductCard';
import PageHead from '../components/PageHead';
import './Wishlist.css';

export default function WishlistPage() {
  const { t } = useTranslation();
  const { items } = useWishlistStore();

  return (
    <div className="wishlist-page page-with-header">
      <PageHead
        title={t('wishlist_page.title', { defaultValue: 'Sevimlilar' })}
        lead={items.length > 0 ? t('wishlist_page.count', { count: items.length, defaultValue: '{{count}} ta mahsulot' }) : null}
      />

      <div className="container wl-wrap">
        {items.length === 0 ? (
          <div className="wl-empty">
            <Heart size={36} strokeWidth={1.6} aria-hidden="true" />
            <h2>{t('wishlist_page.empty_title', { defaultValue: "Hozircha sevimlilar yo'q" })}</h2>
            <p>{t('wishlist_page.empty_text', { defaultValue: "Mahsulot kartasidagi yurakchani bosing: u shu yerda saqlanadi va keyin tezda topasiz." })}</p>
            <Link to="/products" className="btn btn-primary btn-lg">
              {t('wishlist_page.browse', { defaultValue: "Katalogni ko'rish" })}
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
