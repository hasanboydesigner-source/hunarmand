import { Link, useNavigate } from 'react-router-dom';
import { useCartStore } from '../store/useStore';
import { getInitials } from '../data/constants';
import { formatSum } from '../data/craft';
import { ShoppingCart, Plus, Minus, ArrowLeft, MapPin } from 'lucide-react';
import PageHead from '../components/PageHead';
import { toast } from '../motion/toast';
import './Cart.css';

export default function CartPage() {
  const { items, removeItem, updateQuantity, clearCart } = useCartStore();
  const navigate = useNavigate();

  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const shipping = subtotal > 500000 ? 0 : 30000;
  const total = subtotal + shipping;
  const FREE_FROM = 500000;
  const units = items.reduce((s, i) => s + i.quantity, 0);

  // Removing is instant; the toast offers to put the lines back exactly as they were.
  const restore = (snapshot) => useCartStore.setState({ items: snapshot });

  const handleRemove = (key, title) => {
    const snapshot = items;
    removeItem(key);
    toast(`"${title}" savatdan olib tashlandi`, { action: { label: 'Qaytarish', onClick: () => restore(snapshot) } });
  };

  const handleClear = () => {
    const snapshot = items;
    clearCart();
    toast('Savat tozalandi', { action: { label: 'Qaytarish', onClick: () => restore(snapshot) } });
  };

  if (items.length === 0) {
    return (
      <div className="cart-page page-with-header">
        <PageHead title="Savatcha" />
        <div className="container cart-empty">
          <ShoppingCart size={36} strokeWidth={1.6} aria-hidden="true" />
          <h2>Savat hozircha bo'sh</h2>
          <p>Katalogdan buyum tanlang va «+» tugmasini bosing: u shu yerga tushadi. Bir nechta ustadan birga buyurtma berishingiz mumkin.</p>
          <Link to="/products" className="btn btn-primary btn-lg">Katalogni ko'rish</Link>
        </div>
      </div>
    );
  }

  // Group by craftsman: each maker sends their own parcel
  const byCraftsman = items.reduce((acc, item) => {
    const key = item.craftsman?._id || item.craftsman?.id || 'unknown';
    if (!acc[key]) acc[key] = { craftsman: item.craftsman, items: [] };
    acc[key].items.push(item);
    return acc;
  }, {});
  const makers = Object.keys(byCraftsman).length;

  return (
    <div className="cart-page page-with-header">
      <PageHead
        title="Savatcha"
        lead={`${units} ta buyum${makers > 1 ? `, ${makers} ta ustadan` : ''}`}
      />

      <div className="container cart-layout">
        <section className="cart-lines" aria-label="Savatdagi buyumlar">
          {Object.entries(byCraftsman).map(([groupKey, { craftsman, items: groupItems }]) => (
            <div key={groupKey} className="cart-group">
              {craftsman && (
                <div className="cart-maker">
                  <span className="cart-maker-avatar" aria-hidden="true">{getInitials(craftsman.shopName || craftsman.name)}</span>
                  <Link to={`/craftsmen/${craftsman._id || craftsman.id}`} className="cart-maker-name">{craftsman.shopName || craftsman.name}</Link>
                  {craftsman.region && <span className="cart-maker-region"><MapPin size={13} aria-hidden="true" /> {craftsman.region}</span>}
                </div>
              )}

              <ul>
                {groupItems.map((item) => (
                  <li key={item.key} className="cart-line">
                    <Link to={`/products/${item.id}`} className="cart-line-img" tabIndex={-1} aria-hidden="true">
                      {item.image && <img src={item.image} alt="" />}
                    </Link>
                    <div className="cart-line-info">
                      <Link to={`/products/${item.id}`} className="cart-line-title">{item.title}</Link>
                      {item.variant && <p className="cart-line-variant">{item.variant}</p>}
                      <p className="cart-line-unit">{formatSum(item.price)}{item.quantity > 1 && ' dona'}</p>
                      <button type="button" className="cart-line-remove" onClick={() => handleRemove(item.key, item.title)}>
                        Olib tashlash
                      </button>
                    </div>
                    <div className="cart-qty" role="group" aria-label={`${item.title} soni`}>
                      <button type="button" aria-label="Kamaytirish" onClick={() => updateQuantity(item.key, item.quantity - 1)}><Minus size={14} /></button>
                      <output aria-live="polite">{item.quantity}</output>
                      <button
                        type="button"
                        aria-label="Ko'paytirish"
                        disabled={item.inStock !== undefined && item.quantity >= item.inStock}
                        onClick={() => {
                          if (item.inStock !== undefined && item.quantity >= item.inStock) {
                            toast.warning(`Omborda faqat ${item.inStock} ta mavjud`);
                            return;
                          }
                          updateQuantity(item.key, item.quantity + 1);
                        }}
                      ><Plus size={14} /></button>
                    </div>
                    <strong className="cart-line-total">{formatSum(item.price * item.quantity)}</strong>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="cart-after">
            <Link to="/products" className="cart-continue"><ArrowLeft size={15} aria-hidden="true" /> Xaridni davom ettirish</Link>
            <button type="button" className="cart-clear" onClick={handleClear}>Savatni tozalash</button>
          </div>
        </section>

        <aside className="cart-summary" aria-label="Buyurtma xulosasi">
          <h2>Buyurtma</h2>
          <dl>
            <div><dt>Buyumlar ({units} ta)</dt><dd>{formatSum(subtotal)}</dd></div>
            <div><dt>Yetkazib berish</dt><dd className={shipping === 0 ? 'is-free' : ''}>{shipping === 0 ? 'Bepul' : formatSum(shipping)}</dd></div>
          </dl>
          {shipping > 0 && (
            <div className="cart-free">
              <div className="cart-free-bar" aria-hidden="true"><span style={{ width: `${Math.min(100, (subtotal / FREE_FROM) * 100)}%` }} /></div>
              <p>Yana {formatSum(FREE_FROM - subtotal)} qo'shsangiz, yetkazib berish bepul.</p>
            </div>
          )}
          <p className="cart-total"><span>Jami</span><strong>{formatSum(total)}</strong></p>
          <button type="button" className="btn btn-primary btn-lg cart-checkout" onClick={() => navigate('/checkout')}>
            Buyurtmani rasmiylashtirish
          </button>
          <p className="cart-pay">To'lov: Payme, Click, Uzcard, Humo yoki naqd pul</p>
        </aside>
      </div>
    </div>
  );
}
