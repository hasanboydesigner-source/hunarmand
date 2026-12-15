/* ─── Mock Data & Constants ─────────────────────────────────── */

export const CATEGORIES = [
  { id: 'keramika', label: 'Keramika', labelRu: 'Керамика', icon: 'GiPaintedPottery', color: '#e8a042' },
  { id: 'gilam', label: 'Gilam', labelRu: 'Ковры', icon: 'GiWool', color: '#059669' },
  { id: 'zargarlik', label: 'Zargarlik', labelRu: 'Ювелирные', icon: 'GiDiamondRing', color: '#7c3aed' },
  { id: 'yogoch', label: "Yog'och", labelRu: 'Дерево', icon: 'GiWoodBeam', color: '#92400e' },
  { id: 'toʻqimachilik', label: "To'qimachilik", labelRu: 'Ткачество', icon: 'GiSewingMachine', color: '#0891b2' },
  { id: 'naqqoshlik', label: 'Naqqoshlik', labelRu: 'Роспись', icon: 'GiPaintBrush', color: '#db2777' },
  { id: 'misgarlik', label: 'Misgarlik', labelRu: 'Медь', icon: 'GiAnvil', color: '#d97706' },
  { id: 'kandakorlik', label: 'Kandakorlik', labelRu: 'Резьба', icon: 'GiChisel', color: '#16a34a' },
];

/* Products and profiles store the craft either as its id ("misgarlik") or as
   the label a craftsman picked ("Misgarlik", "Yog'och"), with any of the
   apostrophe variants Uzbek text uses. Fold all of them to one id. */
const foldCraft = (s) => String(s || '')
  .toLowerCase()
  .replace(/[ʻʼ'`‘’]/g, '')
  .replace(/\s+/g, '')
  .trim();

export const toCategoryId = (value) => {
  const key = foldCraft(value);
  if (!key) return '';
  const hit = CATEGORIES.find((c) => [c.id, c.label, c.labelRu, c.labelEn].some((v) => v && foldCraft(v) === key));
  return hit ? hit.id : key;
};

export const findCategory = (value) => {
  const id = toCategoryId(value);
  return CATEGORIES.find((c) => c.id === id) || null;
};

export const REGIONS = [
  'Toshkent', 'Samarqand', 'Buxoro', 'Namangan', 'Andijon',
  'Fargʻona', 'Xorazm', 'Surxondaryo', 'Qashqadaryo', 'Jizzax',
  'Sirdaryo', 'Navoiy', 'Qoraqalpogʻiston',
];

export const ORDER_STATUSES = {
  pending: { label: 'Kutilmoqda', color: 'warning' },
  processing: { label: 'Jarayonda', color: 'info' },
  shipped: { label: 'Yuborildi', color: 'info' },
  delivered: { label: 'Yetkazildi', color: 'success' },
  cancelled: { label: 'Bekor qilindi', color: 'error' },
};

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Eng yangi' },
  { value: 'popular', label: 'Mashhur' },
  { value: 'price_asc', label: "Narx: arzondan" },
  { value: 'price_desc', label: "Narx: qimmatdan" },
  { value: 'rating', label: 'Yuqori reyting' },
];

export const MOCK_USERS = [];

/* ─── Mock Products ─────────────────────────────────────────── */
// Accepts VITE_API_URL with or without the trailing /api segment.
const RAW_API = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
export const API_URL = RAW_API.endsWith('/api') ? RAW_API : `${RAW_API}/api`;

export const MOCK_PRODUCTS = [];

/* ─── Mock Craftsmen ─────────────────────────────────────────── */
export const MOCK_CRAFTSMEN = [];

/* ─── Mock Reviews ───────────────────────────────────────────── */
export const MOCK_REVIEWS = [];

/* ─── Formatters ─────────────────────────────────────────────── */
export const formatPrice = (price) =>
  new Intl.NumberFormat('uz-UZ').format(price) + " so'm";

export const formatDate = (dateStr) =>
  new Date(dateStr).toLocaleDateString('uz-UZ', { year: 'numeric', month: 'long', day: 'numeric' });

export const getDiscount = (price, original) =>
  original ? Math.round((1 - price / original) * 100) : 0;

export const getInitials = (name) =>
  name?.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) || '??';

/* Labels for values stored on orders (checkout writes the ids). Older orders used cash/card/online and delivery/pickup. */
export const PAYMENT_LABELS = {
  payme: 'Payme', click: 'Click', uzcard: 'Uzcard', humo: 'Humo',
  cod: 'Naqd pul (yetkazganda)', cash: 'Naqd pul', card: 'Karta', online: "Onlayn to'lov",
};
export const DELIVERY_LABELS = {
  standard: 'Standart, 3–5 kun', express: 'Tezkor, 1–2 kun',
  delivery: 'Yetkazib berish', pickup: "O'zi olib ketadi",
};
