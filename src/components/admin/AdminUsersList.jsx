import { useMemo, useState } from 'react';
import { useAuthStore } from '../../store/useStore';
import { fmtDate } from './adminFormat';
import { Pill, EmptyState, ConfirmDialog, SearchField, Segments } from './AdminUI';

const ROLE = { customer: 'Xaridor', craftsman: 'Usta', admin: 'Admin' };

export default function AdminUsers({ data }) {
  const { users, orders, toggleBan } = data;
  const me = useAuthStore((s) => s.user);
  const [role, setRole] = useState('all');
  const [q, setQ] = useState('');
  const [target, setTarget] = useState(null);

  const orderCount = useMemo(() => {
    const c = {};
    for (const o of orders) if (o.customerId) c[o.customerId] = (c[o.customerId] || 0) + 1;
    return c;
  }, [orders]);

  const counts = useMemo(() => {
    const c = { all: users.length, customer: 0, craftsman: 0, admin: 0, banned: 0 };
    for (const u of users) {
      c[u.role] = (c[u.role] || 0) + 1;
      if (u.status === 'banned') c.banned += 1;
    }
    return c;
  }, [users]);

  const list = users.filter((u) => {
    const byRole = role === 'all' || (role === 'banned' ? u.status === 'banned' : u.role === role);
    const n = q.trim().toLowerCase();
    return byRole && (!n || [u.name, u.email, u.phone].some((v) => v?.toLowerCase().includes(n)));
  });

  const isMe = (u) => String(u._id) === String(me?.id || me?._id);

  return (
    <div className="adm-stack">
      <div className="adm-toolbar">
        <Segments
          label="Rol bo'yicha"
          value={role}
          onChange={setRole}
          options={[
            { value: 'all', label: 'Hammasi', count: counts.all },
            { value: 'customer', label: 'Xaridorlar', count: counts.customer },
            { value: 'craftsman', label: 'Ustalar', count: counts.craftsman },
            { value: 'admin', label: 'Adminlar', count: counts.admin },
            { value: 'banned', label: 'Bloklangan', count: counts.banned },
          ]}
        />
        <SearchField value={q} onChange={setQ} placeholder="Ism, email yoki telefon" />
      </div>

      {list.length === 0 ? (
        <EmptyState title="Foydalanuvchi topilmadi" text="Qidiruv so'zini yoki filtrni o'zgartiring." />
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr><th>Ism</th><th>Aloqa</th><th>Rol</th><th>Buyurtma</th><th className="adm-hide-md">Ro'yxatdan</th><th>Holat</th><th><span className="visually-hidden">Amal</span></th></tr>
            </thead>
            <tbody>
              {list.map((u) => (
                <tr key={u._id}>
                  <td data-label="Ism"><strong>{u.name}</strong>{isMe(u) && <small className="adm-sub">siz</small>}</td>
                  <td data-label="Aloqa" className="adm-cell-contact">
                    <a href={`mailto:${u.email}`}>{u.email}</a>
                    {u.phone && <a className="adm-sub" href={`tel:${u.phone}`}>{u.phone}</a>}
                  </td>
                  <td data-label="Rol">{ROLE[u.role] || u.role}</td>
                  <td data-label="Buyurtma" className="adm-num">{orderCount[u._id] || 0}</td>
                  <td data-label="Ro'yxatdan" className="adm-num adm-hide-md">{fmtDate(u.createdAt)}</td>
                  <td data-label="Holat">{u.status === 'banned' ? <Pill tone="bad">Bloklangan</Pill> : <Pill tone="good">Faol</Pill>}</td>
                  <td data-label="">
                    {!isMe(u) && (
                      <button type="button" className={`btn btn-ghost adm-row-btn ${u.status === 'banned' ? '' : 'adm-danger-text'}`} onClick={() => setTarget(u)}>
                        {u.status === 'banned' ? 'Blokdan chiqarish' : 'Bloklash'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {target && (
        <ConfirmDialog
          title={target.status === 'banned' ? 'Blokdan chiqarish' : 'Foydalanuvchini bloklash'}
          text={target.status === 'banned'
            ? `${target.name} yana tizimga kira oladi va xarid qila oladi.`
            : `${target.name} tizimdan chiqariladi va qayta kira olmaydi.${target.role === 'craftsman' ? ' Uning ustaxonasi katalogdagi ustalar ro\'yxatidan yashiriladi.' : ''}`}
          confirmLabel={target.status === 'banned' ? 'Blokdan chiqarish' : 'Bloklash'}
          danger={target.status !== 'banned'}
          onConfirm={() => toggleBan(target)}
          onClose={() => setTarget(null)}
        />
      )}
    </div>
  );
}
