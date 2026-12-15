import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Menu, X, LayoutDashboard, ShoppingBag, MessageCircle, Settings as SettingsIcon, Bot } from 'lucide-react';
import { useAuthStore } from '../store/useStore';
import { toast } from '../motion/toast';
import axios from 'axios';
import { API_URL } from '../data/constants';
import './Dashboard.css';
import ProductFormModal from '../components/dashboard/ProductFormModal';
import OrderDetailsModal from '../components/dashboard/OrderDetailsModal';

import { useDashboardData } from '../hooks/useDashboardData';
import DashboardSidebar from '../components/dashboard/DashboardSidebar';
import DashboardOverview from '../components/dashboard/DashboardOverview';
import DashboardProducts from '../components/dashboard/DashboardProducts';
import DashboardOrders from '../components/dashboard/DashboardOrders';
import DashboardReviews from '../components/dashboard/DashboardReviews';
import DashboardMessages from '../components/dashboard/DashboardMessages';
import DashboardSettings from '../components/dashboard/DashboardSettings';
import DashboardAdvisor from '../components/dashboard/DashboardAdvisor';

export default function DashboardPage() {
  const { user, updateUser } = useAuthStore();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const defaultTab = searchParams.get('tab') || 'overview';
  const [active, setActive] = useState(defaultTab);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Toasts (src/motion/toast.js)
  const addToast = (message, type = 'success') => {
    if (type === 'success') {
      toast.success(message);
    } else if (type === 'error') {
      toast.error(message);
    } else {
      toast.info(message);
    }
  };

  const dashData = useDashboardData(user, addToast, updateUser);

  // Product Modal
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState({ 
    title: '', price: '', inStock: '', category: 'Keramika', image: '', images: [],
    sku: '', material: '', preparationTime: '', description: ''
  });
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const openAddProduct = () => {
    setEditingProduct(null);
    setProductForm({ 
      title: '', price: '', inStock: '', category: 'Keramika', image: '', images: [],
      sku: '', material: '', preparationTime: '', description: ''
    });
    setShowProductModal(true);
  };

  const openEditProduct = (prod) => {
    setEditingProduct(prod);
    setProductForm({
      title: prod.title || '', price: String(prod.price || ''),
      inStock: String(prod.inStock || ''), category: prod.category || 'Keramika',
      image: prod.image || '', images: prod.images || (prod.image ? [prod.image] : []),
      sku: prod.sku || '', material: prod.material || '', 
      preparationTime: prod.preparationTime || '', description: prod.description || ''
    });
    setShowProductModal(true);
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;
    setIsUploading(true);
    try {
      const uploadedUrls = [];
      for (const file of files) {
        const formData = new FormData();
        formData.append('image', file);
        const { data } = await axios.post(`${API_URL}/upload`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        uploadedUrls.push(data.url);
      }
      setProductForm(prev => {
        const newImages = [...(prev.images || []), ...uploadedUrls];
        return { ...prev, images: newImages, image: newImages[0] || prev.image };
      });
      addToast('Rasmlar muvaffaqiyatli yuklandi!', 'success');
    } catch {
      addToast("Rasm yuklashda xatolik yuz berdi", "error");
    } finally {
      setIsUploading(false);
    }
  };

  const submitProductForm = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    const success = await dashData.handleSaveProduct(editingProduct, productForm);
    setIsSaving(false);
    if (success) setShowProductModal(false);
  };

  // Order Detail Modal
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const openOrderDetails = (order) => { setSelectedOrder(order); setShowOrderModal(true); };

  const [selectedMsg, setSelectedMsg] = useState(null);

  // Counts
  const unreadOrdersCount = dashData.orders?.filter(o => o.status === 'pending').length || 0;
  const unreadMessagesCount = dashData.messages?.filter(m => m.unread || !m.isRead).length || 0;
  const reviewsCount = dashData.reviews?.length || 0;

  // Mobile nav items
  const NAV_MOBILE = [
    { id: 'overview',  label: 'Umumiy',    icon: <LayoutDashboard size={20} /> },
    { id: 'advisor',   label: 'Maslahat', icon: <Bot size={20} /> },
    { id: 'orders',    label: 'Buyurtma',  icon: <ShoppingBag size={20} />, badge: unreadOrdersCount > 0 ? unreadOrdersCount : null },
    { id: 'messages',  label: 'Xabar',     icon: <MessageCircle size={20} />, badge: unreadMessagesCount > 0 ? unreadMessagesCount : null },
    { id: 'settings',  label: 'Profil',    icon: <SettingsIcon size={20} /> },
  ];

  return (
    <div className="dashboard" data-active-tab={active}>
      {/* Mobile Header */}
      <header className="dash-mobile-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 15, color: '#111' }}>
          Hunarmand
        </div>
        <button className="dash-menu-toggle" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
          {mobileMenuOpen ? <X size={20}/> : <Menu size={20}/>}
        </button>
      </header>

      {/* Mobile sidebar overlay */}
      <div className={`dash-sidebar-overlay ${mobileMenuOpen ? 'open' : ''}`} onClick={() => setMobileMenuOpen(false)}>
        <div onClick={e => e.stopPropagation()} style={{ height: '100%' }}>
          <DashboardSidebar 
            active={active} 
            setActive={(tab) => { setActive(tab); setMobileMenuOpen(false); }}
            unreadOrders={unreadOrdersCount}
            unreadMessages={unreadMessagesCount}
            unreadReviews={reviewsCount}
          />
        </div>
      </div>

      {/* Desktop Sidebar */}
      <div className="dash-sidebar-desktop">
        <DashboardSidebar 
          active={active} 
          setActive={setActive}
          unreadOrders={unreadOrdersCount}
          unreadMessages={unreadMessagesCount}
          unreadReviews={reviewsCount}
        />
      </div>

      {/* Main */}
      <main className="dash-main">
        {active === 'overview' && <DashboardOverview products={dashData.products} orders={dashData.orders} reviews={dashData.reviews}/>}
        {active === 'advisor' && <DashboardAdvisor user={user} />}
        {active === 'products' && (
          <DashboardProducts
            products={dashData.products}
            handleDeleteProduct={dashData.handleDeleteProduct}
            openAddProduct={openAddProduct}
            openEditProduct={openEditProduct}
          />
        )}
        {active === 'orders' && (
          <DashboardOrders orders={dashData.orders} openOrderDetails={openOrderDetails}/>
        )}
        {active === 'reviews' && <DashboardReviews reviews={dashData.reviews} handleReplyReview={dashData.handleReplyReview} />}
        {active === 'messages' && (
          <DashboardMessages
            messages={dashData.messages}
            selectedMsg={selectedMsg}
            selectMessageThread={(msg) => setSelectedMsg(dashData.selectMessageThread(msg))}
            handleSendReply={(reply, msg) => setSelectedMsg(dashData.handleSendReply(reply, msg))}
          />
        )}
        {active === 'settings' && (
          <DashboardSettings
            profile={dashData.profile}
            handleSaveProfile={dashData.handleSaveProfile}
            handleSaveShop={dashData.handleSaveShop}
            addToast={addToast}
          />
        )}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="dash-mobile-nav">
        {NAV_MOBILE.map(n => (
          <button
            key={n.id}
            className={`dash-mobile-nav-item ${active === n.id ? 'active' : ''}`}
            onClick={() => setActive(n.id)}
            style={{ position: 'relative' }}
          >
            <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 2 }}>{n.icon}</span>
            <span>{n.label}</span>
            {n.badge && <span className="dash-mobile-badge">{n.badge}</span>}
          </button>
        ))}
      </nav>

      {/* Toasts rendered globally via ToastContainer */}

      {showProductModal && (
        <ProductFormModal
          editing={Boolean(editingProduct)}
          form={productForm}
          setForm={setProductForm}
          onSubmit={submitProductForm}
          onClose={() => setShowProductModal(false)}
          onUpload={handleImageUpload}
          uploading={isUploading}
          saving={isSaving}
        />
      )}

      {showOrderModal && selectedOrder && (
        <OrderDetailsModal
          order={selectedOrder}
          onClose={() => setShowOrderModal(false)}
          onUpdateStatus={dashData.handleUpdateOrderStatus}
        />
      )}
    </div>
  );
}
