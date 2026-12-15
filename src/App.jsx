import { lazy, Suspense, useEffect, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import SearchModal from './components/SearchModal';
import ScrollToTop from './components/ScrollToTop';
import MobileBottomNav from './components/MobileBottomNav';
import { useAuthStore } from './store/useStore';
import { useScrollRefresh } from './motion/useScrollRefresh';
import { useMicroInteractions } from './motion/micro';
import { gsap, prefersReducedMotion } from './motion/gsap';
import { startProgress, doneProgress } from './motion/progress';
import Toaster from './components/Toaster';
import TopProgress from './components/TopProgress';
import Loader from './components/Loader';

// Pages are split into their own chunks; the home page stays in the main bundle for a fast first paint.
import HomePage from './pages/Home';
const ProductsPage = lazy(() => import('./pages/Products'));
const ProductDetailPage = lazy(() => import('./pages/ProductDetail'));
const CraftsmenList = lazy(() => import('./pages/CraftsmenList'));
const CraftsmanProfilePage = lazy(() => import('./pages/CraftsmanProfile'));
const CategoriesPage = lazy(() => import('./pages/Categories'));
const AboutPage = lazy(() => import('./pages/About'));
const CartPage = lazy(() => import('./pages/Cart'));
const CheckoutPage = lazy(() => import('./pages/Checkout'));
const WishlistPage = lazy(() => import('./pages/Wishlist'));
const AuthPage = lazy(() => import('./pages/Auth'));
const DashboardPage = lazy(() => import('./pages/Dashboard'));
const AdminPage = lazy(() => import('./pages/Admin'));
const PrivacyPage = lazy(() => import('./pages/Privacy'));
const TermsPage = lazy(() => import('./pages/Terms'));
const CustomerProfilePage = lazy(() => import('./pages/CustomerProfile'));
const CertificateVerify = lazy(() => import('./pages/CertificateVerify'));
const NotFoundPage = lazy(() => import('./pages/NotFound'));
const CharxLab = lazy(() => import('./pages/lab/CharxLab'));
const Chatbot = lazy(() => import('./components/Chatbot'));
const OnboardingTour = lazy(() => import('./components/OnboardingTour'));

/* ─── Route Guards ───────────────────────────────────────────── */
function ProtectedRoute({ children, redirect = '/auth/login' }) {
  const { isAuthenticated } = useAuthStore();
  const location = useLocation();
  if (!isAuthenticated) {
    return <Navigate to={`${redirect}?redirect=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  }
  return children;
}

function RoleRoute({ children, role, redirect = '/' }) {
  const { user, isAuthenticated } = useAuthStore();
  const location = useLocation();
  if (!isAuthenticated) return <Navigate to={`/auth/login?redirect=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  const hasRole = Array.isArray(role) ? role.includes(user?.role) : user?.role === role;
  if (!hasRole) return <Navigate to={redirect} replace />;
  return children;
}

// Shown while a page's code chunk downloads; also runs the top progress thread.
function PageFallback() {
  useEffect(() => {
    startProgress();
    return doneProgress;
  }, []);
  return <div className="page-fallback"><Loader showLabel /></div>;
}

/**
 * Each new page settles in with one short rise. The first page is skipped (the
 * home hero has its own entrance), and so are query-only changes like filters.
 * Props are cleared afterwards so no transform is left to trap fixed children.
 */
function RouteStage({ children }) {
  const ref = useRef(null);
  const { pathname } = useLocation();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (prefersReducedMotion() || !ref.current) return;
    const tween = gsap.fromTo(ref.current, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power2.out', clearProps: 'all' });
    return () => { tween.kill(); gsap.set(ref.current, { clearProps: 'all' }); };
  }, [pathname]);

  return <div ref={ref} style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>{children}</div>;
}

function AppContent() {
  const location = useLocation();
  const isDashboardOrAdmin = location.pathname.startsWith('/admin') || location.pathname.startsWith('/dashboard');
  useScrollRefresh();
  useMicroInteractions();

  return (
    <div className={`app-container ${!isDashboardOrAdmin ? 'has-bottom-nav' : ''}`} style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <ScrollToTop />
      {!isDashboardOrAdmin && <Suspense fallback={null}><OnboardingTour /></Suspense>}
      {/* Global Components - hidden on admin & dashboard */}
      {!isDashboardOrAdmin && <Header />}
      {!isDashboardOrAdmin && <SearchModal />}
      
      {/* Routing */}
      <RouteStage>
        <Suspense fallback={<PageFallback />}>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/products/:id" element={<ProductDetailPage />} />
          <Route path="/craftsmen" element={<CraftsmenList />} />
          <Route path="/craftsmen/:slug" element={<CraftsmanProfilePage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/verify/:id" element={<CertificateVerify />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/lab/charx" element={<CharxLab />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/auth/login" element={<AuthPage />} />
          <Route path="/auth/register" element={<AuthPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />

          {/* Protected: login kerak */}
          <Route path="/checkout" element={<ProtectedRoute><CheckoutPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><CustomerProfilePage /></ProtectedRoute>} />
          <Route path="/profile/orders" element={<ProtectedRoute><CustomerProfilePage /></ProtectedRoute>} />
          <Route path="/profile/messages" element={<ProtectedRoute><CustomerProfilePage /></ProtectedRoute>} />

          {/* Role protected: faqat hunarmand */}
          {/* Role protected: hunarmand va admin uchun */}
          <Route path="/dashboard" element={<RoleRoute role={['craftsman', 'admin']} redirect="/"><DashboardPage /></RoleRoute>} />

          {/* Role protected: faqat admin */}
          <Route path="/admin" element={<RoleRoute role="admin" redirect="/"><AdminPage /></RoleRoute>} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        </Suspense>
      </RouteStage>

      {!isDashboardOrAdmin && <Footer />}
      {!isDashboardOrAdmin && <Suspense fallback={null}><Chatbot /></Suspense>}
      <MobileBottomNav />
      <Toaster />
      <TopProgress />
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}
