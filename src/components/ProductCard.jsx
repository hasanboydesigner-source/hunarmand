import { Link, useNavigate } from 'react-router-dom';
import { Heart, Star, Plus, Check } from 'lucide-react';
import { useState } from 'react';
import { useCartStore, useWishlistStore, useAuthStore } from '../store/useStore';
import { getDiscount, CATEGORIES } from '../data/constants';
import { toast } from 'react-toastify';
import { useTranslation } from 'react-i18next';
import './ProductCard.css';

const fmt = (n) => new Intl.NumberFormat('uz-UZ').format(n || 0);

export default function ProductCard({ product, viewMode = 'grid' }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();
  const addItem = useCartStore((s) => s.addItem);
  const { toggle, has } = useWishlistStore();
  const [justAdded, setJustAdded] = useState(false);

  const id = product._id || product.id;
  const href = `/products/${id}`;
  const wished = has(id);
  const discount = getDiscount(product.price, product.originalPrice);
  const soldOut = product.inStock === 0;
  const lowStock = product.inStock > 0 && product.inStock <= 3;
  const craftsman = typeof product.craftsman === 'object' ? product.craftsman : null;
  const cat = CATEGORIES.find((c) => c.id === product.category);
  const catLabel = cat ? (i18n.language === 'ru' ? cat.labelRu : cat.label) : product.category;
  const hasReviews = Number(product.reviewCount) > 0;

  const requireLogin = (message) => {
    toast.info(message);
    navigate(`/auth/login?redirect=${encodeURIComponent(href)}`);
  };

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) return requireLogin("Savatga qo'shish uchun hisobingizga kiring");
    addItem(product);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1400);
    toast.success(`"${product.title}" savatga qo'shildi`);
  };

  const handleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) return requireLogin("Sevimlilarga qo'shish uchun hisobingizga kiring");
    toggle(product);
  };

  const price = (
    <div className="pc-price-block">
      <span className="pc-price">{fmt(product.price)}<small> so'm</small></span>
      {discount > 0 && <span className="pc-original">{fmt(product.originalPrice)}</span>}
    </div>
  );

  const cartButton = (
    <button
      type="button"
      className={`pc-cart-btn ${justAdded ? 'is-added' : ''}`}
      onClick={handleAddToCart}
      disabled={soldOut}
      aria-label={soldOut ? t('common.out_of_stock') : `${t('common.add_to_cart')}: ${product.title}`}
    >
      {justAdded ? <Check size={18} /> : <Plus size={18} />}
      {viewMode === 'list' && <span>{t('common.add_to_cart')}</span>}
    </button>
  );

  const wishButton = (
    <button
      type="button"
      className={`pc-wish ${wished ? 'is-on' : ''}`}
      onClick={handleWishlist}
      aria-pressed={wished}
      aria-label={wished ? "Sevimlilardan olib tashlash" : "Sevimlilarga qo'shish"}
    >
      <Heart size={17} fill={wished ? 'currentColor' : 'none'} />
    </button>
  );

  return (
    <article className={`product-card ${viewMode === 'list' ? 'is-list' : ''} ${soldOut ? 'is-soldout' : ''}`}>
      <div className="pc-media">
        <Link to={href} className="pc-arch ravoq" tabIndex={-1} aria-hidden="true">
          <img src={product.image} alt="" loading="lazy" decoding="async" />
        </Link>
        {wishButton}
        {discount > 0 && <span className="pc-tag pc-tag-sale">−{discount}%</span>}
        {soldOut && <span className="pc-tag pc-tag-out">{t('common.out_of_stock')}</span>}
      </div>

      <div className="pc-body">
        <p className="pc-maker">
          {craftsman?.shopName || craftsman?.name || catLabel}
          {craftsman?.region && <span> · {craftsman.region}</span>}
        </p>
        <h3 className="pc-title">
          <Link to={href}>{product.title}</Link>
        </h3>
        {viewMode === 'list' && product.description && (
          <p className="pc-desc">{product.description.replace(/<[^>]+>/g, '').slice(0, 160)}</p>
        )}
        <div className="pc-meta">
          {hasReviews && (
            <span className="pc-rating" aria-label={`Reyting ${Number(product.rating).toFixed(1)} / 5`}>
              <Star size={13} fill="currentColor" /> {Number(product.rating).toFixed(1)}
              <span className="pc-rating-count">({product.reviewCount})</span>
            </span>
          )}
          {lowStock && <span className="pc-low">{product.inStock} ta qoldi</span>}
        </div>
        <div className="pc-footer">
          {price}
          {cartButton}
        </div>
      </div>
    </article>
  );
}
