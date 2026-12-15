import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LayoutDashboard, Package, ShoppingBag, BadgeCheck, Users, ArrowLeft, RotateCw } from 'lucide-react';
import { useAdminData } from '../hooks/useAdminData';
import { useAuthStore } from '../store/useStore';
import BrandMark from '../components/BrandMark';
import AdminOverview from '../components/admin/AdminOverview';
import AdminProducts from '../components/admin/AdminProductsMod';
import AdminOrders from '../components/admin/AdminOrders';
import AdminCraftsmen from '../components/admin/AdminCraftsmen';
import AdminUsers from '../components/admin/AdminUsersList';
import { EmptyState } from '../components/admin/AdminUI';
import Loader from '../components/Loader';
import './Admin.css';

const SECTIONS = [
  { id: 'overview', label: 'Umumiy holat', short: 'Umumiy', icon: LayoutDashboard },
  { id: 'products', label: 'Moderatsiya', short: 'Moderatsiya', icon: Package },
  { id: 'orders', label: 'Buyurtmalar', short: 'Buyurtma', icon: ShoppingBag },
  { id: 'craftsmen', label: 'Ustalar', short: 'Ustalar', icon: BadgeCheck },
  { id: 'users', label: 'Foydalanuvchilar', short: 'Hisoblar', icon: Users },
];

export default function AdminPage() {
  const { user } = useAuthStore();
  const [params, setParams] = useSearchParams();
  const active = SECTIONS.some((s) => s.id === params.get('tab')) ? params.get('tab') : 'overview';
  const data = useAdminData();

  const badges = useMemo(() => ({
    products: data.products.filter((p) => p.status === 'pending').length,
    orders: data.orders.filter((o) => o.status === 'pending').length,
    craftsmen: data.users.filter((u) => u.role === 'craftsman' && !u.isVerified).length,
  }), [data.products, data.orders, data.users]);

  const go = (id) => {
    setParams(id === 'overview' ? {} : { tab: id });
    window.scrollTo({ top: 0 });
  };

  const current = SECTIONS.find((s) => s.id === active);

  return (
    <div className="adm">
      <aside className="adm-side">
        <Link to="/" className="adm-brand" aria-label="Saytga qaytish">
          <BrandMark />
          <span className="adm-brand-tag">admin</span>
        </Link>

        <nav className="adm-nav" aria-label="Admin bo'limlari">
          {SECTIONS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`adm-nav-item ${active === id ? 'is-on' : ''}`}
              aria-current={active === id ? 'page' : undefined}
              onClick={() => go(id)}
            >
              <Icon size={18} strokeWidth={1.8} />
              <span>{label}</span>
              {badges[id] > 0 && <span className="adm-nav-badge" aria-label={`${badges[id]} ta kutmoqda`}>{badges[id]}</span>}
            </button>
          ))}
        </nav>

        <div className="adm-side-foot">
          <div className="adm-me">
            <span className="adm-me-avatar">{user?.name?.[0] || 'A'}</span>
            <span className="adm-me-text">
              <strong>{user?.name}</strong>
              <small>{user?.email}</small>
            </span>
          </div>
          <Link to="/" className="adm-back"><ArrowLeft size={15} /> Saytga qaytish</Link>
        </div>
      </aside>

      <main className="adm-main">
        <header className="adm-top">
          <h1>{current.label}</h1>
          <button type="button" className="btn btn-outline adm-reload" aria-label="Yangilash" onClick={data.reload} disabled={data.status === 'loading'}>
            <RotateCw size={15} className={data.status === 'loading' ? 'adm-spin' : ''} /> <span className="adm-reload-text">Yangilash</span>
          </button>
        </header>

        {data.status === 'error' ? (
          <EmptyState
            title="Ma'lumotlarni yuklab bo'lmadi"
            text="Server bilan aloqa yo'q yoki sessiya muddati tugagan. Qayta urinib ko'ring yoki qaytadan kiring."
            action={<button type="button" className="btn btn-primary" onClick={data.reload}>Qayta yuklash</button>}
          />
        ) : data.status === 'loading' && data.users.length === 0 ? (
          <div className="adm-loading"><Loader showLabel label="Ma'lumotlar yuklanmoqda" /></div>
        ) : (
          <>
            {active === 'overview' && <AdminOverview data={data} badges={badges} go={go} />}
            {active === 'products' && <AdminProducts data={data} />}
            {active === 'orders' && <AdminOrders data={data} />}
            {active === 'craftsmen' && <AdminCraftsmen data={data} />}
            {active === 'users' && <AdminUsers data={data} />}
          </>
        )}
      </main>

      {/* Mobile: sections become a bottom tab bar */}
      <nav className="adm-tabbar" aria-label="Admin bo'limlari">
        {SECTIONS.map(({ id, label, short, icon: Icon }) => (
          <button key={id} type="button" aria-label={label} className={`adm-tab ${active === id ? 'is-on' : ''}`} onClick={() => go(id)}>
            <span className="adm-tab-icon">
              <Icon size={20} strokeWidth={1.8} />
              {badges[id] > 0 && <span className="adm-tab-dot">{badges[id]}</span>}
            </span>
            <span className="adm-tab-label" aria-hidden="true">{short}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
