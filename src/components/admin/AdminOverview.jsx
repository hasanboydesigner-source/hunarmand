import { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ChevronRight } from 'lucide-react';
import { fmtMoney, fmtDate, shortId, ORDER_STATUS } from './adminFormat';
import { Pill } from './AdminUI';

const MONTHS = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyun', 'Iyul', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek'];
const compact = (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(v % 1e6 ? 1 : 0)} mln` : v >= 1e3 ? `${Math.round(v / 1e3)} ming` : String(v));

function RevenueTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="adm-tooltip">
      <strong>{d.label}</strong>
      <span>{fmtMoney(d.revenue)}</span>
      <small>{d.count} ta buyurtma</small>
    </div>
  );
}

export default function AdminOverview({ data, badges, go }) {
  const { users, products, orders } = data;

  const stats = useMemo(() => {
    const live = orders.filter((o) => o.status !== 'cancelled');
    const now = new Date();
    const thisMonth = live.filter((o) => {
      const d = new Date(o.createdAt);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });

    // Last six calendar months, oldest first.
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
      return { key: `${d.getFullYear()}-${d.getMonth()}`, label: `${MONTHS[d.getMonth()]} ${d.getFullYear()}`, short: MONTHS[d.getMonth()], revenue: 0, count: 0 };
    });
    const byKey = Object.fromEntries(months.map((m) => [m.key, m]));
    for (const o of live) {
      const d = new Date(o.createdAt);
      const m = byKey[`${d.getFullYear()}-${d.getMonth()}`];
      if (m) { m.revenue += o.totalAmount || 0; m.count += 1; }
    }

    return {
      revenue: live.reduce((s, o) => s + (o.totalAmount || 0), 0),
      monthRevenue: thisMonth.reduce((s, o) => s + (o.totalAmount || 0), 0),
      monthOrders: thisMonth.length,
      customers: users.filter((u) => u.role === 'customer').length,
      craftsmen: users.filter((u) => u.role === 'craftsman').length,
      approved: products.filter((p) => p.status === 'approved').length,
      months,
    };
  }, [users, products, orders]);

  const todo = [
    { id: 'products', count: badges.products, text: 'mahsulot moderatsiyani kutmoqda' },
    { id: 'orders', count: badges.orders, text: 'yangi buyurtma ishlov kutmoqda' },
    { id: 'craftsmen', count: badges.craftsmen, text: 'usta hali tasdiqlanmagan' },
  ].filter((t) => t.count > 0);

  const recent = orders.slice(0, 6);
  const hasRevenue = stats.months.some((m) => m.revenue > 0);

  return (
    <div className="adm-stack">
      <section className="adm-kpis" aria-label="Asosiy ko'rsatkichlar">
        <div className="adm-kpi adm-kpi-lead">
          <span className="adm-kpi-label">Jami savdo</span>
          <strong className="adm-kpi-value">{fmtMoney(stats.revenue)}</strong>
          <span className="adm-kpi-note">Bu oy: {fmtMoney(stats.monthRevenue)}, {stats.monthOrders} ta buyurtma</span>
        </div>
        <div className="adm-kpi">
          <span className="adm-kpi-label">Buyurtmalar</span>
          <strong className="adm-kpi-value">{orders.length}</strong>
          <span className="adm-kpi-note">{badges.orders} tasi yangi, ishlov kutmoqda</span>
        </div>
        <div className="adm-kpi">
          <span className="adm-kpi-label">Mahsulotlar</span>
          <strong className="adm-kpi-value">{products.length}</strong>
          <span className="adm-kpi-note">{stats.approved} tasi tasdiqlangan</span>
        </div>
        <div className="adm-kpi">
          <span className="adm-kpi-label">Foydalanuvchilar</span>
          <strong className="adm-kpi-value">{users.length}</strong>
          <span className="adm-kpi-note">{stats.craftsmen} usta, {stats.customers} xaridor</span>
        </div>
      </section>

      <section className="adm-panel">
        <h2 className="adm-panel-title">Bugun nima qilish kerak</h2>
        {todo.length === 0 ? (
          <p className="adm-muted">Hammasi ko'rib chiqilgan. Yangi mahsulot yoki buyurtma kelsa, shu yerda chiqadi.</p>
        ) : (
          <ul className="adm-todo">
            {todo.map((t) => (
              <li key={t.id}>
                <button type="button" className="adm-todo-item" onClick={() => go(t.id)}>
                  <strong>{t.count}</strong>
                  <span>{t.text}</span>
                  <ChevronRight size={18} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="adm-split">
        <section className="adm-panel">
          <h2 className="adm-panel-title">Oylik savdo</h2>
          <p className="adm-panel-sub">So'nggi 6 oy, bekor qilingan buyurtmalarsiz</p>
          {hasRevenue ? (
            <div className="adm-chart" role="img" aria-label={`Oylik savdo: ${stats.months.map((m) => `${m.label} ${fmtMoney(m.revenue)}`).join('; ')}`}>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={stats.months} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barCategoryGap="28%">
                  <CartesianGrid vertical={false} stroke="var(--border-light)" />
                  <XAxis dataKey="short" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
                  <YAxis tickLine={false} axisLine={false} width={64} tick={{ fontSize: 12, fill: 'var(--text-muted)' }} tickFormatter={compact} />
                  <Tooltip content={<RevenueTooltip />} cursor={{ fill: 'var(--bg-tertiary)' }} />
                  <Bar dataKey="revenue" fill="var(--lojuvard)" radius={[4, 4, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="adm-muted adm-chart-empty">So'nggi 6 oyda savdo bo'lmagan.</p>
          )}
        </section>

        <section className="adm-panel">
          <div className="adm-panel-head">
            <h2 className="adm-panel-title">So'nggi buyurtmalar</h2>
            <button type="button" className="adm-link" onClick={() => go('orders')}>Hammasi</button>
          </div>
          {recent.length === 0 ? (
            <p className="adm-muted">Hali buyurtma yo'q.</p>
          ) : (
            <ul className="adm-mini-list">
              {recent.map((o) => (
                <li key={o._id}>
                  <span className="adm-mini-main">
                    <strong>{o.customer?.name}</strong>
                    <small>{o.orderNumber || shortId(o._id)} · {fmtDate(o.createdAt)}</small>
                  </span>
                  <span className="adm-mini-side">
                    <strong>{fmtMoney(o.totalAmount)}</strong>
                    <Pill tone={ORDER_STATUS[o.status]?.tone}>{ORDER_STATUS[o.status]?.label || o.status}</Pill>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
