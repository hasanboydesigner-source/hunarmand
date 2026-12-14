import { useMemo, useState } from 'react';
import { Phone, MapPin } from 'lucide-react';
import { fmtMoney, fmtDate, shortId, ORDER_STATUS, ORDER_NEXT, ORDER_ACTION_LABEL } from './adminFormat';
import { Pill, EmptyState, Dialog, ConfirmDialog, SearchField, Segments } from './AdminUI';

const PAYMENT = { cod: 'Naqd (yetkazganda)', payme: 'Payme', click: 'Click', uzcard: 'Uzcard', humo: 'Humo' };
const DELIVERY = { standard: 'Standart (3–5 kun)', express: 'Tezkor (1–2 kun)', pickup: 'Olib ketish' };

function OrderDialog({ order, craftsman, onMove, onClose }) {
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);
  const st = ORDER_STATUS[order.status];
  const next = ORDER_NEXT[order.status] || [];
  const forward = next.filter((s) => s !== 'cancelled');

  const move = async (s) => {
    setBusy(true);
    await onMove(order, s);
    setBusy(false);
  };

  return (
    <Dialog
      wide
      title={`Buyurtma ${order.orderNumber || shortId(order._id)}`}
      onClose={onClose}
      footer={next.length > 0 ? (
        <>
          {next.includes('cancelled') && (
            <button type="button" className="btn btn-ghost adm-danger-text" onClick={() => setConfirmCancel(true)} disabled={busy}>Bekor qilish</button>
          )}
          {forward.map((s) => (
            <button key={s} type="button" className="btn btn-primary" onClick={() => move(s)} disabled={busy}>{ORDER_ACTION_LABEL[s]}</button>
          ))}
        </>
      ) : null}
    >
      <div className="adm-order">
        <div className="adm-order-status">
          <Pill tone={st?.tone}>{st?.label || order.status}</Pill>
          <span className="adm-muted">{fmtDate(order.createdAt)}</span>
        </div>

        <dl className="adm-dl">
          <div><dt>Xaridor</dt><dd>{order.customer?.name}</dd></div>
          <div><dt>Telefon</dt><dd><a href={`tel:${order.customer?.phone}`}><Phone size={14} /> {order.customer?.phone}</a></dd></div>
          <div className="is-full"><dt>Manzil</dt><dd><MapPin size={14} /> {[order.customer?.region, order.customer?.city, order.customer?.street].filter(Boolean).join(', ')}</dd></div>
          <div><dt>Usta</dt><dd>{craftsman ? (craftsman.shopName || craftsman.name) : '—'}</dd></div>
          <div><dt>To'lov</dt><dd>{PAYMENT[order.paymentMethod] || order.paymentMethod}</dd></div>
          <div><dt>Yetkazish</dt><dd>{DELIVERY[order.deliveryMethod] || order.deliveryMethod}</dd></div>
        </dl>

        <table className="adm-items">
          <thead><tr><th>Mahsulot</th><th>Soni</th><th>Narx</th></tr></thead>
          <tbody>
            {order.items?.map((it, i) => (
              <tr key={i}>
                <td><span className="adm-item-name">{it.image && <img src={it.image} alt="" />}{it.title}</span></td>
                <td>{it.quantity}</td>
                <td>{fmtMoney(it.price * it.quantity)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            {order.shippingCost > 0 && <tr><td colSpan={2}>Yetkazish</td><td>{fmtMoney(order.shippingCost)}</td></tr>}
            <tr className="is-total"><td colSpan={2}>Jami</td><td>{fmtMoney(order.totalAmount)}</td></tr>
          </tfoot>
        </table>

        {order.status === 'delivered' && (
          <p className="adm-muted">Yetkazilgan har bir mahsulot uchun xaridorga haqiqiylik sertifikati avtomatik berilgan.</p>
        )}
      </div>

      {confirmCancel && (
        <ConfirmDialog
          title="Buyurtmani bekor qilish"
          text="Buyurtma bekor qilinadi va mahsulotlar omborga qaytariladi. Bu amalni ortga qaytarib bo'lmaydi."
          confirmLabel="Bekor qilish"
          danger
          onConfirm={() => move('cancelled')}
          onClose={() => setConfirmCancel(false)}
        />
      )}
    </Dialog>
  );
}

export default function AdminOrders({ data }) {
  const { orders, users, updateOrderStatus } = data;
  const [filter, setFilter] = useState('pending');
  const [q, setQ] = useState('');
  const [openId, setOpenId] = useState(null);

  const makers = useMemo(() => Object.fromEntries(users.map((u) => [u._id, u])), [users]);

  const counts = useMemo(() => {
    const c = { all: orders.length };
    for (const o of orders) c[o.status] = (c[o.status] || 0) + 1;
    return c;
  }, [orders]);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return orders.filter((o) =>
      (filter === 'all' || o.status === filter)
      && (!needle
        || o.customer?.name?.toLowerCase().includes(needle)
        || o.customer?.phone?.includes(needle)
        || o.orderNumber?.toLowerCase().includes(needle)
        || o.items?.some((i) => i.title?.toLowerCase().includes(needle))));
  }, [orders, filter, q]);

  const open = orders.find((o) => o._id === openId);

  return (
    <div className="adm-stack">
      <div className="adm-toolbar">
        <Segments
          label="Holat bo'yicha"
          value={filter}
          onChange={setFilter}
          options={[
            ...Object.entries(ORDER_STATUS).map(([value, s]) => ({ value, label: s.label, count: counts[value] || 0 })),
            { value: 'all', label: 'Hammasi', count: counts.all },
          ]}
        />
        <SearchField value={q} onChange={setQ} placeholder="Xaridor, telefon yoki raqam" />
      </div>

      {list.length === 0 ? (
        <EmptyState title="Buyurtma topilmadi" text={filter === 'pending' && !q ? "Yangi buyurtma yo'q." : "Qidiruv so'zini yoki holat filtrini o'zgartiring."} />
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr><th>Raqam</th><th>Xaridor</th><th>Mahsulot va usta</th><th>Sana</th><th>Summa</th><th>Holat</th></tr>
            </thead>
            <tbody>
              {list.map((o) => {
                const maker = makers[o.craftsmanId];
                return (
                  <tr key={o._id} onClick={() => setOpenId(o._id)} className="is-clickable">
                    <td data-label="Raqam">
                      <button type="button" className="adm-row-link" onClick={(e) => { e.stopPropagation(); setOpenId(o._id); }}>
                        {o.orderNumber || shortId(o._id)}
                      </button>
                    </td>
                    <td data-label="Xaridor"><strong>{o.customer?.name}</strong><small className="adm-sub">{o.customer?.phone}</small></td>
                    <td data-label="Mahsulot" className="adm-cell-wide">
                      {o.items?.[0]?.title}{o.items?.length > 1 && ` va yana ${o.items.length - 1} ta`}
                      <small className="adm-sub">{maker ? (maker.shopName || maker.name) : 'Usta topilmadi'}</small>
                    </td>
                    <td data-label="Sana" className="adm-num">{fmtDate(o.createdAt)}</td>
                    <td data-label="Summa" className="adm-num">{fmtMoney(o.totalAmount)}</td>
                    <td data-label="Holat"><Pill tone={ORDER_STATUS[o.status]?.tone}>{ORDER_STATUS[o.status]?.label || o.status}</Pill></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {open && (
        <OrderDialog
          order={open}
          craftsman={makers[open.craftsmanId]}
          onMove={updateOrderStatus}
          onClose={() => setOpenId(null)}
        />
      )}
    </div>
  );
}
