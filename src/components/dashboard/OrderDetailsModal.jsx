import { useState } from 'react';
import { Phone, MapPin, Clock, RefreshCw, Truck, Check, XCircle } from 'lucide-react';
import Modal from '../Modal';
import { formatPrice, PAYMENT_LABELS, DELIVERY_LABELS } from '../../data/constants';
import './DashboardModals.css';

const STATUSES = [
  { id: 'pending', label: 'Kutilmoqda', icon: Clock, tone: 'warning' },
  { id: 'processing', label: 'Tayyorlanmoqda', icon: RefreshCw, tone: 'info' },
  { id: 'shipped', label: "Jo'natildi", icon: Truck, tone: 'info' },
  { id: 'delivered', label: 'Yetkazildi', icon: Check, tone: 'success' },
  { id: 'cancelled', label: 'Bekor qilindi', icon: XCircle, tone: 'error' },
];
const FINAL = ['delivered', 'cancelled'];

const fmtDate = (o) => o.date || (o.createdAt ? new Date(o.createdAt).toLocaleDateString('uz-UZ', { day: 'numeric', month: 'long', year: 'numeric' }) : '—');

export default function OrderDetailsModal({ order, onClose, onUpdateStatus }) {
  const [busy, setBusy] = useState(null);
  const [current, setCurrent] = useState(order.status);
  const customer = typeof order.customer === 'object' ? order.customer : { name: order.customer };
  const address = [customer?.region, customer?.city, customer?.street].filter(Boolean).join(', ');
  const total = order.amount || order.totalAmount;
  const status = STATUSES.find((s) => s.id === current);
  const locked = FINAL.includes(current);

  const move = async (id) => {
    if (id === current || locked) return;
    if (id === 'cancelled' && !window.confirm("Buyurtmani bekor qilasizmi? Buni ortga qaytarib bo'lmaydi.")) return;
    setBusy(id);
    const ok = await onUpdateStatus(order._id || order.id, id);
    setBusy(null);
    if (ok) setCurrent(id);
  };

  return (
    <Modal
      size="md"
      title={`Buyurtma ${order.orderNumber || ''}`.trim()}
      description={fmtDate(order)}
      onClose={onClose}
      footer={<button type="button" className="btn btn-primary" onClick={onClose}>Yopish</button>}
    >
      <div className="od-status">
        {status && <span className={`status-badge ${status.tone}`}><status.icon size={14} /> {status.label}</span>}
        {total ? <strong className="od-total">{formatPrice(total)}</strong> : null}
      </div>

      <p className="modal-section-title">Xaridor</p>
      <dl className="od-list">
        <div><dt>Ism</dt><dd>{customer?.name || '—'}</dd></div>
        {customer?.phone && (
          <div><dt>Telefon</dt><dd><a href={`tel:${customer.phone.replace(/\s/g, '')}`} className="od-link"><Phone size={14} /> {customer.phone}</a></dd></div>
        )}
        {customer?.note && <div><dt>Izoh</dt><dd>{customer.note}</dd></div>}
        {address && <div><dt>Manzil</dt><dd><MapPin size={14} className="od-icon" /> {address}</dd></div>}
        {order.paymentMethod && <div><dt>To'lov</dt><dd>{PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod}</dd></div>}
        {order.deliveryMethod && <div><dt>Yetkazish</dt><dd>{DELIVERY_LABELS[order.deliveryMethod] || order.deliveryMethod}</dd></div>}
      </dl>

      <p className="modal-section-title">Tarkibi</p>
      {order.items?.length ? (
        <ul className="od-items">
          {order.items.map((item, idx) => (
            <li key={item._id || idx}>
              {item.image ? <img src={item.image} alt="" /> : <span className="od-noimg" />}
              <div className="od-item-text">
                <span className="od-item-title">{item.title}</span>
                <span className="od-item-meta">{item.quantity} × {formatPrice(item.price || 0)}</span>
              </div>
              <strong>{formatPrice((item.price || 0) * (item.quantity || 1))}</strong>
            </li>
          ))}
        </ul>
      ) : (
        <p className="od-plain">{order.product || '—'}</p>
      )}

      <p className="modal-section-title">Holatni o'zgartirish</p>
      {locked ? (
        <p className="modal-hint">Bu buyurtma yakunlangan, holatini o'zgartirib bo'lmaydi.</p>
      ) : (
        <div className="od-steps" role="group" aria-label="Buyurtma holati">
          {STATUSES.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`od-step ${s.id === current ? 'is-on' : ''} ${s.id === 'cancelled' ? 'is-danger' : ''}`}
              aria-pressed={s.id === current}
              disabled={busy !== null}
              onClick={() => move(s.id)}
            >
              {busy === s.id ? <RefreshCw size={14} className="spin" /> : <s.icon size={14} />} {s.label}
            </button>
          ))}
        </div>
      )}
    </Modal>
  );
}
