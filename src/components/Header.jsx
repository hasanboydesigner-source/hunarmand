import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useState, useRef, useEffect } from 'react';
import { useCartStore, useWishlistStore, useAuthStore, useUIStore } from '../store/useStore';
import { getInitials } from '../data/constants';
import { toast } from '../motion/toast';
import { useBump } from '../motion/micro';
import {
  ShoppingCart, Heart, Search, Menu, X, Sun, Moon,
  User, LogOut, LayoutDashboard, Package, ChevronDown
} from 'lucide-react';
import BrandMark from './BrandMark';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from './LanguageSwitcher';
import './Header.css';

export default function Header() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuthStore();
  const cartCount = useCartStore((s) => s.items.reduce((a, i) => a + i.quantity, 0));
  const wishCount = useWishlistStore((s) => s.items.length);
  const cartBadge = useBump(cartCount);
  const wishBadge = useBump(wishCount);
  const { theme, toggleTheme, openSearch } = useUIStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const profileRef = useRef(null);
  const { pathname } = useLocation();

  // Close menus on navigation; lock page scroll while the mobile drawer is open.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setMenuOpen(false);
    setProfileOpen(false);
  }
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = () => {
    logout();
    setProfileOpen(false);
    toast.info('Hisobdan chiqdingiz');
    navigate('/');
  };

  const navLinks = [
    { to: '/products', label: t('nav.products') },
    { to: '/craftsmen', label: t('nav.craftsmen') },
    { to: '/categories', label: t('nav.categories') },
    { to: '/about', label: t('nav.about') },
  ];

  return (
    <header className={`site-header ${scrolled ? 'scrolled' : ''} ${menuOpen ? 'menu-open' : ''}`}>
      <div className="header-inner container">
        <Link to="/" className="header-logo" aria-label="E-Hunarmand bosh sahifa">
          <BrandMark />
        </Link>

        {/* Desktop Nav */}
        <nav className="header-nav desktop-only" aria-label="Asosiy menyu">
          {navLinks.map((l) => (
            <NavLink key={l.to} to={l.to} className="nav-link">{l.label}</NavLink>
          ))}
        </nav>

        {/* Actions */}
        <div className={`header-actions ${isAuthenticated ? 'is-authenticated' : ''}`}>
          <LanguageSwitcher />
          <button className="icon-btn" onClick={openSearch} title={t('nav.search')} aria-label={t('nav.search')} id="search-btn">
            <Search size={20} />
          </button>
          <button className="icon-btn hide-on-mobile" onClick={toggleTheme} title="Tema" aria-label={theme === 'light' ? 'Tungi rejim' : 'Kunduzgi rejim'}>
            {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
          </button>
          <Link to="/wishlist" className="icon-btn icon-btn-badge hide-on-mobile" id="wishlist-btn" aria-label="Sevimlilar">
            <Heart size={20} />
            {wishCount > 0 && <span ref={wishBadge} className="badge-dot">{wishCount}</span>}
          </Link>
          <Link to="/cart" className="icon-btn icon-btn-badge hide-on-mobile" id="cart-btn" aria-label={t('nav.cart')}>
            <ShoppingCart size={20} />
            {cartCount > 0 && <span ref={cartBadge} className="badge-dot">{cartCount}</span>}
          </Link>

          {isAuthenticated ? (
            <div className="profile-dropdown hide-on-mobile-auth" ref={profileRef}>
              <button className="profile-trigger" onClick={() => setProfileOpen(!profileOpen)} id="profile-btn" aria-expanded={profileOpen} aria-haspopup="menu" aria-label="Hisob menyusi">
                <div className="avatar avatar-sm">
                  {user?.avatar ? (
                    <img src={user.avatar} alt={user.name} className="avatar avatar-sm" />
                  ) : (
                    getInitials(user?.name)
                  )}
                </div>
                <ChevronDown size={14} className={`chevron ${profileOpen ? 'open' : ''}`} />
              </button>
              {profileOpen && (
                <div className="dropdown-menu animate-scaleIn">
                  <div className="dropdown-header">
                    <p className="dropdown-name">{user?.name}</p>
                    <p className="dropdown-role">{user?.role === 'craftsman' ? 'Hunarmand' : user?.role === 'admin' ? 'Admin' : 'Mijoz'}</p>
                  </div>
                  <div className="dropdown-divider" />
                  {(user?.role === 'craftsman' || user?.role === 'admin') && (
                    <Link to="/dashboard" className="dropdown-item" onClick={() => setProfileOpen(false)}>
                      <LayoutDashboard size={15} /> Boshqaruv paneli
                    </Link>
                  )}
                  {(user?.role === 'admin') && (
                    <Link to="/admin" className="dropdown-item" onClick={() => setProfileOpen(false)}>
                      <LayoutDashboard size={15} /> Admin panel
                    </Link>
                  )}
                  <Link to="/profile/orders" className="dropdown-item" onClick={() => setProfileOpen(false)}>
                    <Package size={15} /> Buyurtmalarim
                  </Link>
                  <Link to={user?.role === 'craftsman' ? '/dashboard?tab=settings' : '/profile'} className="dropdown-item" onClick={() => setProfileOpen(false)}>
                    <User size={15} /> Profil
                  </Link>
                  <div className="dropdown-divider" />
                  <button className="dropdown-item danger" onClick={handleLogout}>
                    <LogOut size={15} /> Chiqish
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="auth-buttons desktop-only">
              <Link to="/auth/login" className="btn btn-ghost btn-sm">{t('nav.login')}</Link>
              <Link to="/auth/register" className="btn btn-primary btn-sm" id="register-btn">{t('nav.register')}</Link>
            </div>
          )}

          <button className="icon-btn mobile-only" onClick={() => setMenuOpen(!menuOpen)} id="mobile-menu-btn" aria-expanded={menuOpen} aria-label="Menyu">
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="mobile-menu animate-slideIn">
          <nav className="mobile-nav">
            {navLinks.map((l) => (
              <NavLink key={l.to} to={l.to} className="mobile-nav-link" onClick={() => setMenuOpen(false)}>
                {l.label}
              </NavLink>
            ))}
          </nav>
          <button type="button" className="mobile-theme" onClick={toggleTheme}>
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            {theme === 'light' ? 'Tungi rejim' : 'Kunduzgi rejim'}
          </button>
          {isAuthenticated ? (
            <div className="mobile-auth">
              {(user?.role === 'craftsman' || user?.role === 'admin') && (
                <Link to="/dashboard" className="btn btn-outline" onClick={() => setMenuOpen(false)}>Boshqaruv paneli</Link>
              )}
              {user?.role === 'admin' && (
                <Link to="/admin" className="btn btn-outline" onClick={() => setMenuOpen(false)}>Admin panel</Link>
              )}
              <Link to="/profile/orders" className="btn btn-outline" onClick={() => setMenuOpen(false)}>Buyurtmalarim</Link>
              <button type="button" className="btn btn-ghost" onClick={() => { setMenuOpen(false); handleLogout(); }}>Chiqish</button>
            </div>
          ) : (
            <div className="mobile-auth">
              <Link to="/auth/login" className="btn btn-secondary" onClick={() => setMenuOpen(false)}>{t('nav.login')}</Link>
              <Link to="/auth/register" className="btn btn-primary" onClick={() => setMenuOpen(false)}>{t('nav.register')}</Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
