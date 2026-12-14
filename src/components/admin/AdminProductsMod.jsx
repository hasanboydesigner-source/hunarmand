import { useMemo, useState } from 'react';
import { Check, X, Trash2, RotateCcw, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CATEGORIES } from '../../data/constants';
import { fmtMoney, fmtDate, PRODUCT_STATUS } from './adminFormat';
import { Pill, EmptyState, Dialog, ConfirmDialog, SearchField, Segments } from './AdminUI';

const REASONS = [
  "Rasm sifati past yoki mahsulot ko'rinmaydi",
  "Qo'lda yasalgan buyum emas",
  "Ta'rif yoki narx noto'g'ri",
  'Kategoriya noto\'g\'ri tanlangan',
];

function RejectDialog({ product, onReject, onClose }) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!reason.trim()) return;
    setBusy(true);
    const ok = await onReject(product, 'rejected', reason.trim());
    setBusy(false);
    if (ok) onClose();
  };
  return (
    <Dialog
      title="Mahsulotni rad etish"
      onClose={onClose}
      footer={(
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Bekor qilish</button>
          <button type="submit" form="reject-form" className="btn btn-accent" disabled={busy || !reason.trim()}>Rad etish</button>
        </>
      )}
    >
      <form id="reject-form" onSubmit={submit} className="adm-form">
        <p className="adm-dialog-text">
          «{product.title}» katalogdan yashiriladi. Sababni usta o'z panelida ko'radi va tuzatib qayta yuborishi mumkin.
        </p>
        <div className="adm-chips" role="group" aria-label="Tez tanlash">
          {REASONS.map((r) => (
            <button key={r} type="button" className={`adm-chip ${reason === r ? 'is-on' : ''}`} onClick={() => setReason(r)}>{r}</button>
          ))}
        </div>
        <label className="form-label" htmlFor="reject-reason">Sabab</label>
        <textarea id="reject-reason" className="form-input" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} required />
      </form>
    </Dialog>
  );
}

export default function AdminProducts({ data }) {
  const { products, setProductStatus, deleteProduct } = data;
  const [filter, setFilter] = useState('pending');
  const [q, setQ] = useState('');
  const [rejecting, setRejecting] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const counts = useMemo(() => {
    const c = { all: products.length, pending: 0, approved: 0, rejected: 0 };
    for (const p of products) c[p.status] = (c[p.status] || 0) + 1;
    return c;
  }, [products]);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return products.filter((p) =>
      (filter === 'all' || p.status === filter)
      && (!needle
        || p.title?.toLowerCase().includes(needle)
        || p.craftsman?.name?.toLowerCase().includes(needle)
        || p.craftsman?.shopName?.toLowerCase().includes(needle)));
  }, [products, filter, q]);

  const catLabel = (id) => CATEGORIES.find((c) => c.id === id)?.label || id;

  return (
    <div className="adm-stack">
      <div className="adm-toolbar">
        <Segments
          label="Holat bo'yicha"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'pending', label: 'Kutilmoqda', count: counts.pending },
            { value: 'approved', label: 'Tasdiqlangan', count: counts.approved },
            { value: 'rejected', label: 'Rad etilgan', count: counts.rejected },
            { value: 'all', label: 'Hammasi', count: counts.all },
          ]}
        />
        <SearchField value={q} onChange={setQ} placeholder="Mahsulot yoki usta nomi" />
      </div>

      {list.length === 0 ? (
        <EmptyState
          title={filter === 'pending' && !q ? "Moderatsiya navbati bo'sh" : 'Mos mahsulot topilmadi'}
          text={filter === 'pending' && !q ? "Ustalar yangi mahsulot qo'shganda, ular shu yerda paydo bo'ladi." : "Qidiruv so'zini yoki holat filtrini o'zgartiring."}
        />
      ) : (
        <ul className="adm-cards">
          {list.map((p) => {
            const st = PRODUCT_STATUS[p.status] || PRODUCT_STATUS.pending;
            return (
              <li key={p._id} className="adm-prod">
                <img className="adm-prod-img" src={p.image} alt="" loading="lazy" />
                <div className="adm-prod-body">
                  <div className="adm-prod-top">
                    <h3>{p.title}</h3>
                    <Pill tone={st.tone}>{st.label}</Pill>
                  </div>
                  <p className="adm-prod-meta">
                    {p.craftsman?.shopName || p.craftsman?.name || 'Usta topilmadi'} · {catLabel(p.category)} · {fmtDate(p.createdAt)}
                  </p>
                  <p className="adm-prod-figures">
                    <strong>{fmtMoney(p.price)}</strong>
                    <span>Omborda: {p.inStock} ta</span>
                    <span>Sotilgan: {p.sold || 0} ta</span>
                  </p>
                  {p.description && <p className="adm-prod-desc">{p.description.replace(/<[^>]+>/g, '').slice(0, 220)}</p>}
                  {p.status === 'rejected' && p.rejectReason && <p className="adm-prod-reason">Sabab: {p.rejectReason}</p>}
                </div>
                <div className="adm-prod-actions">
                  {p.status !== 'approved' && (
                    <button type="button" className="btn btn-primary" onClick={() => setProductStatus(p, 'approved')}>
                      <Check size={16} /> Tasdiqlash
                    </button>
                  )}
                  {p.status !== 'rejected' && (
                    <button type="button" className="btn btn-outline" onClick={() => setRejecting(p)}>
                      <X size={16} /> Rad etish
                    </button>
                  )}
                  {p.status === 'rejected' && (
                    <button type="button" className="btn btn-outline" onClick={() => setProductStatus(p, 'pending')}>
                      <RotateCcw size={16} /> Qayta ko'rib chiqish
                    </button>
                  )}
                  <div className="adm-prod-secondary">
                    {p.status !== 'rejected' && (
                      <Link to={`/products/${p._id}`} target="_blank" className="adm-icon-btn" aria-label="Saytda ochish"><ExternalLink size={16} /></Link>
                    )}
                    <button type="button" className="adm-icon-btn is-danger" onClick={() => setDeleting(p)} aria-label={`${p.title} — o'chirish`}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {rejecting && <RejectDialog product={rejecting} onReject={setProductStatus} onClose={() => setRejecting(null)} />}
      {deleting && (
        <ConfirmDialog
          title="Mahsulotni o'chirish"
          text={`«${deleting.title}» butunlay o'chiriladi va uni tiklab bo'lmaydi. Agar mahsulotni faqat katalogdan yashirmoqchi bo'lsangiz, rad eting.`}
          confirmLabel="O'chirish"
          danger
          onConfirm={() => deleteProduct(deleting)}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
