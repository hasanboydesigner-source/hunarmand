import { useMemo, useState } from 'react';
import { BadgeCheck, MapPin, Phone, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CATEGORIES } from '../../data/constants';
import { fmtMoney, fmtDate } from './adminFormat';
import { Pill, EmptyState, ConfirmDialog, SearchField, Segments } from './AdminUI';

export default function AdminCraftsmen({ data }) {
  const { users, products, orders, toggleVerify } = data;
  const [filter, setFilter] = useState('unverified');
  const [q, setQ] = useState('');
  const [unverifying, setUnverifying] = useState(null);

  const makers = useMemo(() => {
    const stats = {};
    for (const p of products) {
      const id = p.craftsman?._id || p.craftsman;
      if (!id) continue;
      stats[id] = stats[id] || { products: 0, pending: 0, revenue: 0, orders: 0 };
      stats[id].products += 1;
      if (p.status === 'pending') stats[id].pending += 1;
    }
    for (const o of orders) {
      if (o.status === 'cancelled') continue;
      const s = (stats[o.craftsmanId] = stats[o.craftsmanId] || { products: 0, pending: 0, revenue: 0, orders: 0 });
      s.orders += 1;
      s.revenue += o.totalAmount || 0;
    }
    return users
      .filter((u) => u.role === 'craftsman')
      .map((u) => ({ ...u, stats: stats[u._id] || { products: 0, pending: 0, revenue: 0, orders: 0 } }));
  }, [users, products, orders]);

  const counts = {
    unverified: makers.filter((m) => !m.isVerified).length,
    verified: makers.filter((m) => m.isVerified).length,
    all: makers.length,
  };

  const list = makers
    .filter((m) => filter === 'all' || (filter === 'verified' ? m.isVerified : !m.isVerified))
    .filter((m) => {
      const n = q.trim().toLowerCase();
      return !n || [m.name, m.shopName, m.region, m.email].some((v) => v?.toLowerCase().includes(n));
    })
    .sort((a, b) => b.stats.products - a.stats.products);

  const craft = (id) => CATEGORIES.find((c) => c.id === id)?.label;

  return (
    <div className="adm-stack">
      <p className="adm-intro">
        Tasdiqlangan ustalar katalogda <BadgeCheck size={15} className="adm-inline-icon" /> belgisi bilan chiqadi. Tasdiqlashdan oldin usta bilan bog'lanib, ustaxona haqiqatan borligini tekshiring.
      </p>
      <div className="adm-toolbar">
        <Segments
          label="Tasdiq holati"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'unverified', label: 'Tasdiqlanmagan', count: counts.unverified },
            { value: 'verified', label: 'Tasdiqlangan', count: counts.verified },
            { value: 'all', label: 'Hammasi', count: counts.all },
          ]}
        />
        <SearchField value={q} onChange={setQ} placeholder="Ism, ustaxona yoki viloyat" />
      </div>

      {list.length === 0 ? (
        <EmptyState title="Usta topilmadi" text={filter === 'unverified' && !q ? 'Barcha ustalar tasdiqlangan.' : "Qidiruv so'zini yoki filtrni o'zgartiring."} />
      ) : (
        <ul className="adm-makers">
          {list.map((m) => (
            <li key={m._id} className="adm-maker">
              <div className="adm-maker-head">
                <span className="adm-maker-avatar ravoq">{(m.shopName || m.name)?.[0]}</span>
                <div className="adm-maker-id">
                  <h3>
                    {m.shopName || m.name}
                    {m.isVerified && <BadgeCheck size={17} className="adm-verified" aria-label="Tasdiqlangan" />}
                  </h3>
                  <p>{m.name}{m.status === 'banned' && <> · <Pill tone="bad">Bloklangan</Pill></>}</p>
                </div>
              </div>
              <p className="adm-maker-meta">
                {craft(m.specialty) && <span>{craft(m.specialty)}</span>}
                {m.region && <span><MapPin size={13} /> {m.region}</span>}
                {m.phone && <a href={`tel:${m.phone}`}><Phone size={13} /> {m.phone}</a>}
                <span>Ro'yxatdan: {fmtDate(m.createdAt)}</span>
              </p>
              <dl className="adm-maker-stats">
                <div><dt>Mahsulot</dt><dd>{m.stats.products}{m.stats.pending > 0 && <small> ({m.stats.pending} kutmoqda)</small>}</dd></div>
                <div><dt>Buyurtma</dt><dd>{m.stats.orders}</dd></div>
                <div><dt>Savdo</dt><dd>{fmtMoney(m.stats.revenue)}</dd></div>
              </dl>
              <div className="adm-maker-actions">
                {m.isVerified ? (
                  <button type="button" className="btn btn-outline" onClick={() => setUnverifying(m)}>Tasdiqni bekor qilish</button>
                ) : (
                  <button type="button" className="btn btn-primary" onClick={() => toggleVerify(m)}><BadgeCheck size={16} /> Tasdiqlash</button>
                )}
                <Link to={`/craftsmen/${m._id}`} target="_blank" className="adm-icon-btn" aria-label="Profilni saytda ochish"><ExternalLink size={16} /></Link>
              </div>
            </li>
          ))}
        </ul>
      )}

      {unverifying && (
        <ConfirmDialog
          title="Tasdiqni bekor qilish"
          text={`«${unverifying.shopName || unverifying.name}» katalogda tasdiqlangan belgisiz ko'rinadi. Mahsulotlari sotuvda qoladi.`}
          confirmLabel="Bekor qilish"
          danger
          onConfirm={() => toggleVerify(unverifying)}
          onClose={() => setUnverifying(null)}
        />
      )}
    </div>
  );
}
