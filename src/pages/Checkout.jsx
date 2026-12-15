import { useState, useEffect } from 'react';
import { Link, Navigate } from 'react-router-dom';
import axios from 'axios';
import { CheckCircle2, ChevronLeft, Truck, Zap, Store, Wallet, CreditCard, Pencil, Loader2 } from 'lucide-react';
import { useCartStore, useAuthStore } from '../store/useStore';
import { API_URL, REGIONS } from '../data/constants';
import { formatSum as formatPrice } from '../data/craft';
import './Checkout.css';

const STEPS = ['Manzil', "To'lov", 'Tasdiqlash'];

const DELIVERY = [
  { id: 'standard', icon: Truck, title: 'Standart yetkazish', note: '3–5 ish kuni' },
  { id: 'express', icon: Zap, title: 'Tezkor yetkazish', note: '1–2 ish kuni' },
  { id: 'pickup', icon: Store, title: "O'zim olib ketaman", note: 'Usta manzilini telefonda aytadi' },
];

const PAYMENT = [
  { id: 'cod', icon: Wallet, title: 'Naqd pul', note: 'Buyumni qabul qilganda kuryerga yoki ustaga to‘laysiz' },
  { id: 'payme', icon: CreditCard, title: 'Payme', note: "Usta qo'ng'iroq qilib, Payme orqali to'lovni kelishadi" },
  { id: 'click', icon: CreditCard, title: 'Click', note: "Usta qo'ng'iroq qilib, Click orqali to'lovni kelishadi" },
  { id: 'uzcard', icon: CreditCard, title: 'Uzcard', note: "Usta qo'ng'iroq qilib, karta orqali to'lovni kelishadi" },
  { id: 'humo', icon: CreditCard, title: 'Humo', note: "Usta qo'ng'iroq qilib, karta orqali to'lovni kelishadi" },
];

const shippingFor = (subtotal, method) => (method === 'pickup' ? 0 : method === 'express' ? 60000 : subtotal > 500000 ? 0 : 30000);

const matchRegion = (raw) => {
  if (!raw) return '';
  const fold = (s) => s.toLowerCase().replace(/[ʻʼ'`‘’]/g, '');
  const clean = fold(raw.trim());
  return REGIONS.find((r) => clean.includes(fold(r)) || fold(r).includes(clean)) || '';
};

// "+998 90 123 45 67" from whatever digits were typed.
const formatPhone = (value) => {
  let d = value.replace(/\D/g, '');
  if (d.startsWith('998')) d = d.slice(3);
  d = d.slice(0, 9);
  const parts = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean);
  return parts.length ? `+998 ${parts.join(' ')}` : '';
};

export default function CheckoutPage() {
  const { items, clearCart } = useCartStore();
  const { user } = useAuthStore();
  const [step, setStep] = useState(1);
  const [address, setAddress] = useState({ name: '', phone: '', region: '', city: '', street: '', note: '' });
  const [delivery, setDelivery] = useState('standard');
  const [payMethod, setPayMethod] = useState('cod');
  const [errors, setErrors] = useState({});
  const [placing, setPlacing] = useState(false);
  const [placeError, setPlaceError] = useState('');
  const [result, setResult] = useState(null);

  // Prefill from the signed-in profile; never overwrite what was already typed.
  useEffect(() => {
    if (!user?.id) return undefined;
    let alive = true;
    const fill = (src) => setAddress((prev) => ({
      ...prev,
      name: prev.name || src.name || '',
      phone: prev.phone || (src.phone ? formatPhone(src.phone) : ''),
      region: prev.region || matchRegion(src.region),
      city: prev.city || src.city || '',
      street: prev.street || src.street || src.address || '',
    }));
    fill(user);
    axios.get(`${API_URL}/auth/users/${user.id}`).then(({ data }) => alive && data && fill(data)).catch(() => {});
    return () => { alive = false; };
  }, [user]);

  const count = items.reduce((s, i) => s + i.quantity, 0);
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const shipping = shippingFor(subtotal, delivery);
  const total = subtotal + shipping;
  const needsAddress = delivery !== 'pickup';

  if (result) {
    return (
      <div className="checkout-page page-with-header">
        <div className="container co-done">
          <span className="co-done-mark"><CheckCircle2 size={40} /></span>
          <h1>Buyurtma qabul qilindi</h1>
          <p>
            Usta 24 soat ichida <strong>{address.phone}</strong> raqamiga qo'ng'iroq qilib, buyurtmani tasdiqlaydi
            {payMethod === 'cod' ? '.' : " va to'lovni kelishadi."}
          </p>
          <ul className="co-done-numbers">
            {result.map((n) => <li key={n}>{n}</li>)}
          </ul>
          <div className="co-done-actions">
            <Link to="/profile/orders" className="btn btn-primary btn-lg">Buyurtmalarimni ko'rish</Link>
            <Link to="/products" className="btn btn-ghost btn-lg">Xaridni davom ettirish</Link>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) return <Navigate to="/cart" replace />;

  const setField = (key) => (e) => {
    const value = key === 'phone' ? formatPhone(e.target.value) : e.target.value;
    setAddress({ ...address, [key]: value });
    if (errors[key]) setErrors({ ...errors, [key]: undefined });
  };

  const validateAddress = () => {
    const next = {};
    if (address.name.trim().length < 2) next.name = 'Qabul qiluvchining ismini yozing';
    if (address.phone.replace(/\D/g, '').length !== 12) next.phone = "Telefon raqamini to'liq yozing: +998 90 123 45 67";
    if (needsAddress) {
      if (!address.region) next.region = 'Viloyatni tanlang';
      if (!address.city.trim()) next.city = 'Shahar yoki tumanni yozing';
      if (!address.street.trim()) next.street = "Ko'cha va uy raqamini yozing";
    }
    setErrors(next);
    if (Object.keys(next).length) {
      document.getElementById(`co-${Object.keys(next)[0]}`)?.focus();
      return false;
    }
    return true;
  };

  const goTo = (n) => { setStep(n); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const placeOrder = async () => {
    if (placing) return;
    setPlacing(true);
    setPlaceError('');
    try {
      const customer = needsAddress ? address : { name: address.name, phone: address.phone, note: address.note };
      const { data } = await axios.post(`${API_URL}/orders`, {
        customer,
        items: items.map((i) => ({ product: i._id || i.id, quantity: i.quantity })),
        paymentMethod: payMethod,
        deliveryMethod: delivery,
      });
      setResult(data.orders.map((o) => o.orderNumber));
      clearCart();
      window.scrollTo({ top: 0 });
    } catch (err) {
      setPlaceError(err.response?.data?.message || "Buyurtma yuborilmadi. Internet aloqasini tekshirib, qayta urinib ko'ring.");
    } finally {
      setPlacing(false);
    }
  };

  const field = (key, label, input) => (
    <div className={`form-group ${errors[key] ? 'has-error' : ''}`}>
      <label className="form-label" htmlFor={`co-${key}`}>{label}</label>
      {input}
      {errors[key] && <p className="co-error" id={`co-${key}-error`}>{errors[key]}</p>}
    </div>
  );
  const aria = (key) => ({ id: `co-${key}`, 'aria-invalid': errors[key] ? 'true' : undefined, 'aria-describedby': errors[key] ? `co-${key}-error` : undefined });

  const deliveryInfo = DELIVERY.find((d) => d.id === delivery);
  const payInfo = PAYMENT.find((p) => p.id === payMethod);

  return (
    <div className="checkout-page page-with-header">
      <div className="container co-layout">
        <div className="co-main">
          <Link to="/cart" className="co-back"><ChevronLeft size={16} /> Savatga qaytish</Link>
          <h1 className="co-title">Buyurtmani rasmiylashtirish</h1>

          <ol className="co-steps" aria-label="Bosqichlar">
            {STEPS.map((label, i) => {
              const n = i + 1;
              const state = step === n ? 'is-current' : step > n ? 'is-done' : '';
              return (
                <li key={label} className={state} aria-current={step === n ? 'step' : undefined}>
                  <span className="co-step-num">{step > n ? <CheckCircle2 size={16} /> : n}</span>
                  <span className="co-step-label">{label}</span>
                </li>
              );
            })}
          </ol>

          {step === 1 && (
            <form className="co-card" noValidate onSubmit={(e) => { e.preventDefault(); if (validateAddress()) goTo(2); }}>
              <h2>Yetkazish usuli</h2>
              <div className="co-options" role="radiogroup" aria-label="Yetkazish usuli">
                {DELIVERY.map((d) => {
                  const price = shippingFor(subtotal, d.id);
                  return (
                    <label key={d.id} className={`co-option ${delivery === d.id ? 'is-on' : ''}`}>
                      <input type="radio" name="delivery" value={d.id} checked={delivery === d.id} onChange={() => setDelivery(d.id)} />
                      <d.icon size={20} className="co-option-icon" aria-hidden="true" />
                      <span className="co-option-text"><strong>{d.title}</strong><span>{d.note}</span></span>
                      <span className="co-option-price">{price === 0 ? 'Bepul' : formatPrice(price)}</span>
                    </label>
                  );
                })}
              </div>
              {delivery === 'standard' && subtotal <= 500000 && (
                <p className="co-hint">Yana {formatPrice(500001 - subtotal)}lik xarid qilsangiz, standart yetkazish bepul bo'ladi.</p>
              )}

              <h2>{needsAddress ? 'Qabul qiluvchi va manzil' : 'Qabul qiluvchi'}</h2>
              <div className="co-grid">
                {field('name', "Ism va familiya", <input {...aria('name')} className="form-input" autoComplete="name" value={address.name} onChange={setField('name')} />)}
                {field('phone', 'Telefon', <input {...aria('phone')} className="form-input" type="tel" inputMode="tel" autoComplete="tel" placeholder="+998 90 123 45 67" value={address.phone} onChange={setField('phone')} />)}
                {needsAddress && (
                  <>
                    {field('region', 'Viloyat', (
                      <select {...aria('region')} className="form-input form-select" autoComplete="address-level1" value={address.region} onChange={setField('region')}>
                        <option value="">Tanlang</option>
                        {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                      </select>
                    ))}
                    {field('city', 'Shahar yoki tuman', <input {...aria('city')} className="form-input" autoComplete="address-level2" value={address.city} onChange={setField('city')} />)}
                    <div className="co-span">
                      {field('street', "Ko'cha, uy va xonadon", <input {...aria('street')} className="form-input" autoComplete="street-address" placeholder="Masalan: Navoiy ko'chasi 12, 5-xonadon" value={address.street} onChange={setField('street')} />)}
                    </div>
                  </>
                )}
                <div className="co-span">
                  {field('note', "Izoh (ixtiyoriy)", <textarea {...aria('note')} className="form-input" rows={2} maxLength={300} placeholder="Mo'ljal, qo'ng'iroq qilish uchun qulay vaqt…" value={address.note} onChange={setField('note')} />)}
                </div>
              </div>

              <div className="co-nav">
                <span />
                <button type="submit" className="btn btn-primary btn-lg">To'lov usulini tanlash</button>
              </div>
            </form>
          )}

          {step === 2 && (
            <div className="co-card">
              <h2>To'lov usuli</h2>
              <div className="co-options" role="radiogroup" aria-label="To'lov usuli">
                {PAYMENT.map((p) => (
                  <label key={p.id} className={`co-option ${payMethod === p.id ? 'is-on' : ''}`}>
                    <input type="radio" name="payment" value={p.id} checked={payMethod === p.id} onChange={() => setPayMethod(p.id)} />
                    <p.icon size={20} className="co-option-icon" aria-hidden="true" />
                    <span className="co-option-text"><strong>{p.title}</strong><span>{p.note}</span></span>
                  </label>
                ))}
              </div>
              <p className="co-hint">Saytda karta ma'lumotlari so'ralmaydi. Hech kimga karta raqami yoki SMS kodni aytmang.</p>

              <div className="co-nav">
                <button type="button" className="btn btn-ghost" onClick={() => goTo(1)}><ChevronLeft size={16} /> Orqaga</button>
                <button type="button" className="btn btn-primary btn-lg" onClick={() => goTo(3)}>Buyurtmani tekshirish</button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="co-card">
              <h2>Hammasi to'g'rimi?</h2>
              <dl className="co-review">
                <div>
                  <dt>Qabul qiluvchi</dt>
                  <dd>{address.name}, {address.phone}</dd>
                  <button type="button" className="co-edit" onClick={() => goTo(1)} aria-label="Qabul qiluvchini o'zgartirish"><Pencil size={14} /> O'zgartirish</button>
                </div>
                <div>
                  <dt>Yetkazish</dt>
                  <dd>
                    {deliveryInfo.title}, {deliveryInfo.note.toLowerCase()}
                    {needsAddress && <><br />{[address.region, address.city, address.street].filter(Boolean).join(', ')}</>}
                    {address.note && <><br /><em>{address.note}</em></>}
                  </dd>
                  <button type="button" className="co-edit" onClick={() => goTo(1)} aria-label="Yetkazishni o'zgartirish"><Pencil size={14} /> O'zgartirish</button>
                </div>
                <div>
                  <dt>To'lov</dt>
                  <dd>{payInfo.title}. {payInfo.note}</dd>
                  <button type="button" className="co-edit" onClick={() => goTo(2)} aria-label="To'lovni o'zgartirish"><Pencil size={14} /> O'zgartirish</button>
                </div>
              </dl>

              {placeError && <div className="co-alert" role="alert">{placeError}</div>}

              <div className="co-nav">
                <button type="button" className="btn btn-ghost" onClick={() => goTo(2)} disabled={placing}><ChevronLeft size={16} /> Orqaga</button>
                <button type="button" className="btn btn-primary btn-lg" onClick={placeOrder} disabled={placing} aria-busy={placing}>
                  {placing ? <><Loader2 size={16} className="co-spin" /> Yuborilmoqda…</> : `Buyurtma berish, ${formatPrice(total)}`}
                </button>
              </div>
              <p className="co-terms">
                Buyurtma berish orqali <Link to="/terms">foydalanish shartlari</Link>ga rozilik bildirasiz.
              </p>
            </div>
          )}
        </div>

        <aside className="co-summary" aria-label="Buyurtma tarkibi">
          <h2>Savatda {count} ta buyum</h2>
          <ul className="co-items">
            {items.map((i) => (
              <li key={i.key}>
                <span className="co-item-img">
                  <img src={i.image} alt="" />
                  {i.quantity > 1 && <span className="co-item-qty">{i.quantity}</span>}
                </span>
                <span className="co-item-title">{i.title}</span>
                <strong>{formatPrice(i.price * i.quantity)}</strong>
              </li>
            ))}
          </ul>
          <dl className="co-sum">
            <div><dt>Mahsulotlar</dt><dd>{formatPrice(subtotal)}</dd></div>
            <div><dt>Yetkazish</dt><dd className={shipping === 0 ? 'is-free' : ''}>{shipping === 0 ? 'Bepul' : formatPrice(shipping)}</dd></div>
            <div className="is-total"><dt>Jami</dt><dd>{formatPrice(total)}</dd></div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
