import { NavLink, useLocation } from 'react-router-dom';
import { Home, LayoutGrid, Heart, ShoppingBag, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuthStore, useCartStore, useWishlistStore } from '../store/useStore';
import { useBump } from '../motion/micro';
import './MobileBottomNav.css';

export default function MobileBottomNav() {
  const { t } = useTranslation();
  const { user, isAuthenticated } = useAuthStore();
  const cartCount = useCartStore((s) => s.items.reduce((a, i) => a + (i.quantity || 1), 0));
  const wishCount = useWishlistStore((s) => s.items.length);
  const { pathname } = useLocation();
  const bumps = { '/wishlist': useBump(wishCount), '/cart': useBump(cartCount) };

  if (pathname.startsWith('/dashboard') || pathname.startsWith('/admin')) return null;

  const profileTo = !isAuthenticated
    ? '/auth/login'
    : user?.role === 'craftsman' ? '/dashboard' : '/profile';

  const items = [
    { to: '/', end: true, icon: Home, label: t('nav.home') },
    { to: '/products', icon: LayoutGrid, label: t('nav.products') },
    { to: '/wishlist', icon: Heart, label: t('mobile_nav.wishlist'), badge: wishCount },
    { to: '/cart', icon: ShoppingBag, label: t('nav.cart'), badge: cartCount },
    { to: profileTo, icon: User, label: isAuthenticated ? t('nav.profile') : t('nav.login') },
  ];

  return (
    <nav className="mobile-bottom-nav" aria-label={t('mobile_nav.label')}>
      {items.map(({ to, end, icon: Icon, label, badge }) => (
        <NavLink key={label} to={to} end={end} className={({ isActive }) => `mbn-item ${isActive ? 'active' : ''}`}>
          <span className="mbn-icon">
            <Icon size={22} strokeWidth={1.8} />
            {badge > 0 && <span ref={bumps[to]} className="mbn-badge">{badge > 99 ? '99+' : badge}</span>}
          </span>
          <span className="mbn-label">{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
