import { Link } from 'react-router-dom';
import { Heart, Star, Plus, Check } from 'lucide-react';
import { useRef, useState } from 'react';
import { useCartStore, useWishlistStore } from '../store/useStore';
import { getDiscount, findCategory } from '../data/constants';
import { craftGlaze, formatSum } from '../data/craft';
import { toast } from '../motion/toast';
import { flyToCart } from '../motion/flyToCart';
import { useTranslation } from 'react-i18next';
import CategoryIcon from './CategoryIcon';
import './ProductCard.css';

/**
 * A product on a plaster shelf: the photograph whole (never cropped into a
 * shape), a glaze-coloured rule naming the craft, then maker, title, rating
 * and price. Hovering shows the second photograph when there is one.
 */
export default function ProductCard({ product, viewMode = 'grid' }) {
  const { t, i18n } = useTranslation();
  const addItem = useCartStore((s) => s.addItem);
  const { toggle, has } = useWishlistStore();
  const [justAdded, setJustAdded] = useState(false);
  const [broken, setBroken] = useState(false);
  const imgRef = useRef(null);

  const id = product._id || product.id;
  const href = `/products/${id}`;
  const wished = has(id);
  const discount = getDiscount(product.price, product.originalPrice);
  const soldOut = Number(product.inStock) <= 0;
  const lowStock = product.inStock > 0 && product.inStock <= 3;
  const craftsman = typeof product.craftsman === 'object' ? product.craftsman : null;
  const cat = findCategory(product.category);
  const catLabel = cat ? (i18n.language === 'ru' ? cat.labelRu : cat.label) : product.category;
  const hasReviews = Number(product.reviewCount) > 0;
  const second = Array.isArray(product.images) ? product.images.find((src) => src && src !== product.image) : null;
  const maker = craftsman?.shopName || craftsman?.name;

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addItem(product);
    flyToCart(imgRef.current);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1400);
    toast.success(`"${product.title}" savatga qo'shildi`);
  };

  const handleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggle(product);
  };

  return (
    <article
      className={`product-card${viewMode === 'list' ? ' is-list' : ''}${soldOut ? ' is-soldout' : ''}${second && !broken ? ' has-second' : ''}`}
      style={{ '--glaze': craftGlaze(product.category) }}
    >
      <div className="pc-media">
        <Link to={href} className="pc-shelf" tabIndex={-1} aria-hidden="true">
          {product.image && !broken ? (
            <>
              <img ref={imgRef} className="pc-img" src={product.image} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)} />
              {second && <img className="pc-img pc-img-alt" src={second} alt="" loading="lazy" decoding="async" />}
            </>
          ) : (
            <span className="pc-placeholder"><CategoryIcon name={cat?.icon} size={40} /></span>
          )}
        </Link>
        <button
          type="button"
          className={`pc-wish${wished ? ' is-on' : ''}`}
          onClick={handleWishlist}
          aria-pressed={wished}
          aria-label={wished ? t('product_card.unwish', 'Sevimlilardan olib tashlash') : t('product_card.wish', "Sevimlilarga qo'shish")}
        >
          <Heart size={17} fill={wished ? 'currentColor' : 'none'} />
        </button>
        {(discount > 0 || soldOut) && (
          <span className={`pc-tag ${soldOut ? 'pc-tag-out' : 'pc-tag-sale'}`}>
            {soldOut ? t('common.out_of_stock') : `−${discount}%`}
          </span>
        )}
      </div>

      <div className="pc-body">
        <p className="pc-craft">
          <span className="pc-craft-name">{catLabel}</span>
          {craftsman?.region && <span className="pc-region">{craftsman.region}</span>}
        </p>
        <h3 className="pc-title">
          <Link to={href}>{product.title}</Link>
        </h3>
        {maker && <p className="pc-maker">{maker}</p>}
        {viewMode === 'list' && product.description && (
          <p className="pc-desc">{product.description.replace(/<[^>]+>/g, '').slice(0, 160)}</p>
        )}
        {(hasReviews || lowStock) && (
          <div className="pc-meta">
            {hasReviews && (
              <span className="pc-rating" aria-label={`${t('product_card.rating', 'Reyting')} ${Number(product.rating).toFixed(1)} / 5`}>
                <Star size={13} fill="currentColor" aria-hidden="true" /> {Number(product.rating).toFixed(1)}
                <span className="pc-rating-count">({product.reviewCount})</span>
              </span>
            )}
            {lowStock && <span className="pc-low">{t('product_card.left', { count: product.inStock, defaultValue: `${product.inStock} ta qoldi` })}</span>}
          </div>
        )}
        <div className="pc-footer">
          <div className="pc-price-block">
            <span className="pc-price">{formatSum(product.price)}</span>
            {discount > 0 && <s className="pc-original">{formatSum(product.originalPrice)}</s>}
          </div>
          <button
            type="button"
            className={`pc-cart-btn${justAdded ? ' is-added' : ''}`}
            onClick={handleAddToCart}
            disabled={soldOut}
            aria-label={soldOut ? t('common.out_of_stock') : `${t('common.add_to_cart')}: ${product.title}`}
          >
            {justAdded ? <Check size={18} /> : <Plus size={18} />}
            {viewMode === 'list' && <span>{t('common.add_to_cart')}</span>}
          </button>
        </div>
      </div>
    </article>
  );
}
