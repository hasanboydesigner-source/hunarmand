import { useState, useEffect } from 'react';
import axios from 'axios';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Thumbs, FreeMode } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/thumbs';
import 'swiper/css/free-mode';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { MOCK_PRODUCTS, getDiscount, MOCK_CRAFTSMEN, API_URL, toCategoryId, findCategory, getInitials } from '../data/constants';
import { craftGlaze, formatSum } from '../data/craft';
import { useCartStore, useWishlistStore, useAuthStore } from '../store/useStore';
import ProductCard from '../components/ProductCard';
import { ProductDetailSkeleton } from '../components/Skeletons';
import CategoryIcon from '../components/CategoryIcon';
import { toast } from '../motion/toast';
import { Star, Heart, ShoppingCart, MapPin, ChevronRight, MessageCircle, Plus, Minus, BadgeCheck, Truck, RotateCcw, Send, ShieldCheck, Box } from 'lucide-react';
import Modal from '../components/Modal';
import './ProductDetail.css';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const addItem = useCartStore((s) => s.addItem);
  const { toggle, has } = useWishlistStore();
  const { user } = useAuthStore();
  const [qty, setQty] = useState(1);
  const [thumbsSwiper, setThumbsSwiper] = useState(null);
  const [show3D, setShow3D] = useState(false);

  // Load the 3D viewer only when a shopper asks for it.
  useEffect(() => {
    if (!show3D || customElements.get('model-viewer')) return;
    const script = document.createElement('script');
    script.type = 'module';
    script.src = 'https://ajax.googleapis.com/ajax/libs/model-viewer/3.4.0/model-viewer.min.js';
    document.head.appendChild(script);
  }, [show3D]);

  // Review Form
  const [reviewForm, setReviewForm] = useState({ rating: 5, author: '', text: '' });
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [isSendingMessage, setIsSendingMessage] = useState(false);

  const enrichProductWithCraftsman = (pData) => {
    if (!pData) return pData;
    const c = pData.craftsman;
    if (!c) return pData;

    const name = typeof c === 'object' ? c.name : '';
    const specialty = pData.category || '';
    
    const mockC = MOCK_CRAFTSMEN?.find(mc => 
      mc.name?.toLowerCase() === name.toLowerCase() ||
      (specialty && mc.specialty?.toLowerCase() === specialty.toLowerCase())
    );

    const coverImageFallback = specialty === 'keramika'
      ? 'https://holiday-golightly.com/wp-content/uploads/2023/08/DSC0207-1024x683.jpg'
      : specialty === 'gilam'
      ? 'https://central-asia.guide/wp-content/uploads/2024/12/Uzbek-carpet-veawing-1024x682.jpg'
      : specialty === 'zargarlik'
      ? 'https://api.society.uz/media/news/photo_2024-05-06_12-35-19_2.webp'
      : specialty === 'yogoch'
      ? 'https://minio.tbcbank.uz/web-tbcbank-uz-strapi-admin-cms/uploads/1-kokand.jpeg'
      : specialty === 'toʻqimachilik' || specialty === 'to\'qimachilik'
      ? 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=800&q=80'
      : specialty === 'naqqoshlik'
      ? 'https://www.advantour.com/img/uzbekistan/bukhara/ustoz-shogird-miniature-workshop3.jpg'
      : specialty === 'misgarlik'
      ? 'https://api.society.uz/media/news/BQ8A4028.webp'
      : 'https://images.unsplash.com/photo-1452860606245-08befc0ff44b?auto=format&fit=crop&q=80';

    const enrichedCraftsman = typeof c === 'object' ? {
      ...c,
      coverImage: c.coverImage || mockC?.coverImage || coverImageFallback,
      rating: c.rating || 0,
      reviewCount: c.reviewCount || 0,
      totalSales: c.totalSales || 0,
      yearsExp: c.yearsExp || 0,
      responseTime: c.responseTime || null,
      totalProducts: c.totalProducts || 0,
    } : c;

    return {
      ...pData,
      rating: pData.rating || 0,
      reviewCount: pData.reviewCount || 0,
      craftsman: enrichedCraftsman
    };
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        // Fallback for mock IDs if they start with 'p' (e.g. p1, p2) or are not 24 char mongo IDs
        if (id.length < 10) {
          const mockP = MOCK_PRODUCTS.find((p) => p.id === id);
          if (mockP) {
            setProduct(mockP);
            setRelated(MOCK_PRODUCTS.filter(p => p.category === mockP.category && p.id !== id).slice(0, 4));
            setIsLoading(false);
            return;
          }
        }
        
        // Fetch from API
        const { data: pData } = await axios.get(`${API_URL}/products/${id}`);
        const enrichedMain = enrichProductWithCraftsman(pData);
        setProduct(enrichedMain);
        
        // Fetch all products for related (simple logic for demo)
        const { data: allData } = await axios.get(`${API_URL}/products`);
        setRelated(allData.filter(p => toCategoryId(p.category) === toCategoryId(pData.category) && p._id !== id).map(p => enrichProductWithCraftsman(p)).slice(0, 4));
        
        // Track view
        if (id.length >= 10) {
          axios.post(`${API_URL}/products/${id}/view`).catch(e => console.log('View track xatosi:', e.message));
        }
      } catch (err) {
        console.error("Xatolik:", err);
        // Fallback to mock data if API fails or product not found
        const mockP = MOCK_PRODUCTS.find((p) => p.id === id || p._id === id);
        if (mockP) {
          setProduct(mockP);
          setRelated(MOCK_PRODUCTS.filter(p => p.category === mockP.category && p.id !== id && p._id !== id).slice(0, 4));
        }
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [id]);

  const wished = product ? has(product._id || product.id) : false;
  const reviews = product?.reviews || [];
  const discount = product ? getDiscount(product.price, product.originalPrice) : 0;

  if (isLoading) return (
    <div className="page-with-header">
      <ProductDetailSkeleton />
    </div>
  );

  if (!product) return (
    <div className="page-with-header not-found">
      <h2>Mahsulot topilmadi</h2>
      <Link to="/products" className="btn btn-primary">Barcha mahsulotlar</Link>
    </div>
  );

  const images = product.images?.length ? product.images : [product.image];

  // Cart and wishlist live on the device, so guests can use them; sign-in is asked at checkout.
  const handleAddToCart = () => {
    addItem(product, qty);
    toast.success(`${qty} ta "${product.title}" savatga qo'shildi`, { action: { label: "Savatga o'tish", onClick: () => navigate('/cart') } });
  };

  const handleBuyNow = () => {
    addItem(product, qty);
    navigate('/checkout');
  };

  const handleWishlist = () => {
    toggle(product);
    toast(wished ? 'Sevimlilardan olib tashlandi' : "Sevimlilarga qo'shildi");
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.error("Iltimos, sharh qoldirish uchun tizimga kiring!");
      return;
    }
    if (!reviewForm.text.trim()) {
      toast.error("Sharh matnini kiriting!");
      return;
    }
    // Duplicate review check — bir foydalanuvchi bir marta sharh yoza oladi
    const alreadyReviewed = reviews.some(
      r => r.author === user.name || r.userId === user.id
    );
    if (alreadyReviewed) {
      toast.warning("Siz bu mahsulotga allaqachon sharh qoldirgansiз!");
      return;
    }
    try {
      setIsSubmittingReview(true);
      await axios.post(`${API_URL}/products/${product._id || product.id}/reviews`, {
        author: user.name || 'Mijoz',
        userId: user.id,
        rating: reviewForm.rating,
        text: reviewForm.text
      });
      toast.success("Sharhingiz muvaffaqiyatli saqlandi!");
      setReviewForm({ rating: 5, author: '', text: '' });
      setProduct(prev => ({
        ...prev,
        reviews: [...(prev.reviews || []), {
          _id: Date.now(), author: user.name || 'Mijoz', userId: user.id, rating: reviewForm.rating, text: reviewForm.text, createdAt: new Date().toISOString()
        }],
        reviewCount: (prev.reviewCount || 0) + 1,
        rating: prev.rating
      }));
    } catch (err) {
      toast.error("Sharh saqlashda xatolik yuz berdi");
    } finally {
      setIsSubmittingReview(false);
    }
  };

// Messages need an account; send guests to sign in and bring them back here.
  const openMessage = () => {
    if (!user) { navigate(`/auth/login?redirect=${encodeURIComponent(location.pathname)}`); return; }
    setShowMessageModal(true);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.error("Xabar yuborish uchun tizimga kiring!");
      return;
    }
    if (!messageText.trim()) return;
    try {
      setIsSendingMessage(true);
      await axios.post(`${API_URL}/messages`, {
        sender: user.name,
        senderId: user.id || user._id,
        receiverId: product.craftsman?._id || product.craftsman?.id || product.craftsman,
        text: messageText,
        productId: product._id || product.id,
        avatar: user.avatar || ''
      });
      toast.success("Xabar muvaffaqiyatli yuborildi!");
      setShowMessageModal(false);
      setMessageText('');
    } catch (err) {
      toast.error("Xabar yuborishda xatolik yuz berdi");
    } finally {
      setIsSendingMessage(false);
    }
  };


  const cat = findCategory(product.category);
  const catId = toCategoryId(product.category);
  const catLabel = cat?.label || product.category;
  const maker = product.craftsman && typeof product.craftsman === 'object' ? product.craftsman : null;
  const makerName = maker?.shopName || maker?.name;
  const makerId = maker?._id || maker?.id;
  const inStock = Number(product.inStock) > 0;
  const lowStock = inStock && product.inStock <= 3;
  const rating = Number(product.rating || 0);
  const facts = [
    ['Material', product.material || product.materials],
    ["O'lchami", product.dimensions],
    ["Og'irligi", product.weight],
    ['Tayyorlash muddati', product.preparationTime || product.productionTime],
    ['Artikul', product.sku],
  ].filter(([, v]) => v);
  const stars = (value, size) => [1, 2, 3, 4, 5].map((s) => (
    <Star key={s} size={size} fill={s <= Math.round(value) ? 'currentColor' : 'none'} aria-hidden="true" />
  ));

  return (
    <div className="pd-page page-with-header" style={{ '--glaze': craftGlaze(product.category) }}>
      <div className="container">
        <nav className="pd-crumbs" aria-label="Sahifa yo'li">
          <Link to="/">Bosh sahifa</Link><ChevronRight size={13} aria-hidden="true" />
          <Link to="/products">Mahsulotlar</Link><ChevronRight size={13} aria-hidden="true" />
          <Link to={`/products?category=${catId}`}>{catLabel}</Link><ChevronRight size={13} aria-hidden="true" />
          <span aria-current="page">{product.title}</span>
        </nav>
      </div>

      <div className="container pd-grid">
        {/* ── Gallery: the object whole, on a plaster shelf ── */}
        <section className="pd-gallery" aria-label="Rasmlar">
          <div className="pd-stage">
            {show3D && product.model3DUrl ? (
              <model-viewer
                src={product.model3DUrl}
                ios-src={product.model3DUrl}
                poster={product.image}
                alt={product.title}
                shadow-intensity="1"
                camera-controls
                auto-rotate
                ar
                class="pd-model"
              >
                <button slot="ar-button" className="pd-ar-btn">AR da ko'rish</button>
              </model-viewer>
            ) : (
              <Swiper
                spaceBetween={0}
                thumbs={{ swiper: thumbsSwiper && !thumbsSwiper.destroyed ? thumbsSwiper : null }}
                modules={[FreeMode, Navigation, Thumbs]}
                className="pd-swiper"
              >
                {images.map((img, i) => (
                  <SwiperSlide key={i} className="pd-slide">
                    <img src={img} alt={`${product.title}, ${i + 1}-rasm`} fetchPriority={i === 0 ? 'high' : 'auto'} />
                  </SwiperSlide>
                ))}
              </Swiper>
            )}

            {discount > 0 && !show3D && <span className="pd-badge">−{discount}%</span>}
            {product.model3DUrl && (
              <button type="button" className="pd-3d-btn" onClick={() => setShow3D(!show3D)}>
                <Box size={16} aria-hidden="true" /> {show3D ? "Rasmlarni ko'rish" : "3D ko'rinish"}
              </button>
            )}
          </div>

          {images.length > 1 && (
            <Swiper
              onSwiper={setThumbsSwiper}
              spaceBetween={10}
              slidesPerView="auto"
              freeMode
              watchSlidesProgress
              modules={[FreeMode, Navigation, Thumbs]}
              className="pd-thumbs"
            >
              {images.map((img, i) => (
                <SwiperSlide key={i} className="pd-thumb">
                  <img src={img} alt="" />
                </SwiperSlide>
              ))}
            </Swiper>
          )}
        </section>

        {/* ── Buying panel ── */}
        <aside className="pd-buy">
          <Link to={`/products?category=${catId}`} className="pd-craft">
            <CategoryIcon name={cat?.icon} size={15} /> {catLabel}
          </Link>
          <h1 className="pd-title">{product.title}</h1>

          <div className="pd-proof">
            {product.reviewCount > 0 ? (
              <a href="#sharhlar" className="pd-proof-rating">
                <span className="pd-stars" aria-hidden="true">{stars(rating, 15)}</span>
                <strong>{rating.toFixed(1)}</strong>
                <span>{product.reviewCount} ta sharh</span>
              </a>
            ) : (
              <span className="pd-proof-muted">Hali sharh yo'q</span>
            )}
            {product.sold > 0 && <span className="pd-proof-muted">{product.sold} ta sotilgan</span>}
          </div>

          <div className="pd-price-row">
            <span className="pd-price">{formatSum(product.price)}</span>
            {discount > 0 && <s className="pd-was">{formatSum(product.originalPrice)}</s>}
          </div>

          <p className={`pd-stock ${!inStock ? 'is-out' : lowStock ? 'is-low' : 'is-in'}`}>
            {!inStock ? 'Hozir sotuvda yo\'q' : lowStock ? `Faqat ${product.inStock} ta qoldi` : 'Sotuvda bor'}
          </p>

          {inStock ? (
            <div className="pd-actions">
              <div className="pd-qty" role="group" aria-label="Soni">
                <button type="button" onClick={() => setQty(Math.max(1, qty - 1))} disabled={qty <= 1} aria-label="Kamaytirish"><Minus size={15} /></button>
                <output aria-live="polite">{qty}</output>
                <button
                  type="button"
                  onClick={() => setQty(Math.min(product.inStock, qty + 1))}
                  disabled={qty >= product.inStock}
                  aria-label="Ko'paytirish"
                ><Plus size={15} /></button>
              </div>
              <button type="button" className="btn btn-primary btn-lg pd-add" onClick={handleAddToCart}>
                <ShoppingCart size={18} aria-hidden="true" /> Savatga qo'shish
              </button>
              <button
                type="button"
                className={`pd-wish${wished ? ' is-on' : ''}`}
                onClick={handleWishlist}
                aria-pressed={wished}
                aria-label={wished ? 'Sevimlilardan olib tashlash' : "Sevimlilarga qo'shish"}
              >
                <Heart size={20} fill={wished ? 'currentColor' : 'none'} />
              </button>
              <button type="button" className="pd-buy-now" onClick={handleBuyNow}>Hozir sotib olish</button>
            </div>
          ) : (
            <div className="pd-actions">
              <button type="button" className="btn btn-primary btn-lg pd-add" onClick={openMessage}>
                <MessageCircle size={18} aria-hidden="true" /> Ustadan buyurtma qilish
              </button>
              <button
                type="button"
                className={`pd-wish${wished ? ' is-on' : ''}`}
                onClick={handleWishlist}
                aria-pressed={wished}
                aria-label={wished ? 'Sevimlilardan olib tashlash' : "Sevimlilarga qo'shish"}
              >
                <Heart size={20} fill={wished ? 'currentColor' : 'none'} />
              </button>
              <p className="pd-out-note">Usta xuddi shunday buyumni sizga alohida yasab berishi mumkin. Narx va muddatni xabarda kelishib olasiz.</p>
            </div>
          )}

          {/* The maker: who made it and how to reach them */}
          {maker && (
            <div className="pd-maker">
              <span className="pd-maker-avatar" aria-hidden="true">{getInitials(makerName)}</span>
              <div className="pd-maker-body">
                <p className="pd-maker-name">
                  {makerName}
                  {maker.isVerified && <BadgeCheck size={16} className="pd-verified" aria-label="Tasdiqlangan usta" />}
                </p>
                {maker.region && <p className="pd-maker-region"><MapPin size={13} aria-hidden="true" /> {maker.region}</p>}
              </div>
              <div className="pd-maker-links">
                {makerId && <Link to={`/craftsmen/${makerId}`}>Ustaning do'koni</Link>}
                <button type="button" onClick={openMessage}>Xabar yozish</button>
                {maker.telegram && (
                  <a href={`https://t.me/${maker.telegram}`} target="_blank" rel="noreferrer"><Send size={13} aria-hidden="true" /> Telegram</a>
                )}
              </div>
            </div>
          )}

          <ul className="pd-assure">
            <li><ShieldCheck size={17} aria-hidden="true" /> Haqiqiylik sertifikati bilan</li>
            <li><Truck size={17} aria-hidden="true" /> O'zbekiston bo'ylab yetkazib berish</li>
            <li><RotateCcw size={17} aria-hidden="true" /> Sifatsiz bo'lsa, 3 kun ichida qaytarish</li>
          </ul>
        </aside>
      </div>

      {/* ── About and reviews: read in full, no tabs to hunt through ── */}
      <div className="container pd-more">
        <section className="pd-about">
          <h2>Buyum haqida</h2>
          {product.description
            ? <p className="pd-desc">{product.description}</p>
            : <p className="pd-desc pd-muted">Usta hali tavsif yozmagan. Savolingizni xabarda bering.</p>}
          {product.careInstructions && <p className="pd-desc"><strong>Parvarish:</strong> {product.careInstructions}</p>}
          {facts.length > 0 && (
            <dl className="pd-facts">
              {facts.map(([k, v]) => (
                <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
          )}
        </section>

        <section className="pd-reviews" id="sharhlar">
          <div className="pd-reviews-head">
            <h2>Sharhlar</h2>
            {reviews.length > 0 && (
              <p className="pd-score">
                <strong>{rating.toFixed(1)}</strong>
                <span className="pd-stars" aria-hidden="true">{stars(rating, 16)}</span>
                <span>{product.reviewCount} ta sharh</span>
              </p>
            )}
          </div>

          {reviews.length === 0 ? (
            <p className="pd-muted">Bu buyumga hali sharh yozilmagan. Sotib olgan bo'lsangiz, birinchi bo'lib fikr qoldiring.</p>
          ) : (
            <ul className="pd-review-list">
              {reviews.map((r, i) => (
                <li key={r._id || r.id || i} className="pd-review">
                  <div className="pd-review-head">
                    <span className="pd-review-avatar" aria-hidden="true">{(r.author || r.name || '?')[0]}</span>
                    <strong>{r.author}</strong>
                    <span className="pd-stars pd-stars-sm" aria-label={`${r.rating} / 5`}>{stars(r.rating, 12)}</span>
                    {r.createdAt && <time dateTime={r.createdAt}>{new Date(r.createdAt).toLocaleDateString('uz-UZ')}</time>}
                  </div>
                  <p>{r.text}</p>
                </li>
              ))}
            </ul>
          )}

          <div className="pd-review-form">
            {user && reviews.some((r) => r.author === user.name || r.userId === user.id) ? (
              <p className="pd-muted">Siz bu buyumga sharh qoldirgansiz. Har bir buyumga bitta sharh yoziladi.</p>
            ) : user ? (
              <form onSubmit={handleReviewSubmit}>
                <h3>Sharh yozish</h3>
                <div className="pd-rate" role="radiogroup" aria-label="Baho">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      role="radio"
                      aria-checked={reviewForm.rating === s}
                      aria-label={`${s} yulduz`}
                      className={s <= reviewForm.rating ? 'is-on' : ''}
                      onClick={() => setReviewForm((prev) => ({ ...prev, rating: s }))}
                    >
                      <Star size={22} fill={s <= reviewForm.rating ? 'currentColor' : 'none'} />
                    </button>
                  ))}
                </div>
                <label className="visually-hidden" htmlFor="pd-review-text">Sharh matni</label>
                <textarea
                  id="pd-review-text"
                  className="form-input"
                  placeholder="Buyum sizga qanday keldi? Sifati, o'lchami, yetkazib berish haqida yozing."
                  rows={4}
                  value={reviewForm.text}
                  onChange={(e) => setReviewForm((prev) => ({ ...prev, text: e.target.value }))}
                  required
                />
                <button type="submit" className="btn btn-primary" disabled={isSubmittingReview || !reviewForm.text.trim()}>
                  {isSubmittingReview ? 'Yuborilmoqda…' : 'Sharhni yuborish'}
                </button>
              </form>
            ) : (
              <p className="pd-muted">
                Sharh yozish uchun <Link to={`/auth/login?redirect=${encodeURIComponent(location.pathname)}`}>hisobingizga kiring</Link>.
              </p>
            )}
          </div>
        </section>
      </div>

      {related.length > 0 && (
        <section className="container pd-related">
          <h2>Shu hunardan yana</h2>
          <div className="products-grid">
            {related.map((p) => <ProductCard key={p._id || p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* Mobile: the price and the main action stay within reach */}
      <div className="pd-bar">
        <div className="pd-bar-price">
          <span>{formatSum(product.price)}</span>
          {!inStock && <small>Sotuvda yo'q</small>}
        </div>
        {inStock ? (
          <button type="button" className="btn btn-primary pd-bar-btn" onClick={handleAddToCart}>
            <ShoppingCart size={17} aria-hidden="true" /> Savatga
          </button>
        ) : (
          <button type="button" className="btn btn-primary pd-bar-btn" onClick={openMessage}>
            <MessageCircle size={17} aria-hidden="true" /> Buyurtma
          </button>
        )}
      </div>

      {showMessageModal && (
        <Modal
          size="sm"
          title="Ustaga xabar"
          description={`${makerName || 'Usta'} sizga shu yerda javob beradi. Javobni profilingizdagi Xabarlar bo'limida ko'rasiz.`}
          onClose={() => setShowMessageModal(false)}
          busy={isSendingMessage}
          footer={(
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setShowMessageModal(false)} disabled={isSendingMessage}>Bekor qilish</button>
              <button type="submit" form="craftsman-message-form" className="btn btn-primary" disabled={isSendingMessage || !messageText.trim()}>
                {isSendingMessage ? 'Yuborilmoqda…' : 'Xabarni yuborish'}
              </button>
            </>
          )}
        >
          <form id="craftsman-message-form" onSubmit={handleSendMessage}>
            <label className="form-label" htmlFor="craftsman-message">Xabaringiz</label>
            <textarea
              id="craftsman-message"
              className="form-input"
              rows={5}
              maxLength={1000}
              placeholder="Masalan: buyurtma qancha vaqtda tayyor bo'ladi? O'lchamini o'zgartirish mumkinmi?"
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              required
            />
            <p className="modal-hint">{messageText.length}/1000</p>
          </form>
        </Modal>
      )}
    </div>
  );
}
