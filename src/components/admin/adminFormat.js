// Shared formatting and status vocabulary for the admin panel.
export const fmtMoney = (n) => `${new Intl.NumberFormat('uz-UZ').format(Math.round(n || 0))} so'm`;
const pad = (n) => String(n).padStart(2, '0');
export const fmtDate = (d) => {
  if (!d) return '—';
  const x = new Date(d);
  return `${pad(x.getDate())}.${pad(x.getMonth() + 1)}.${x.getFullYear()}`;
};
export const shortId = (id = '') => String(id).slice(-6).toUpperCase();

export const PRODUCT_STATUS = {
  pending: { label: 'Kutilmoqda', tone: 'warn' },
  approved: { label: 'Tasdiqlangan', tone: 'good' },
  rejected: { label: 'Rad etilgan', tone: 'bad' },
};

export const ORDER_STATUS = {
  pending: { label: 'Yangi', tone: 'warn' },
  processing: { label: 'Tayyorlanmoqda', tone: 'info' },
  shipped: { label: "Yo'lda", tone: 'info' },
  delivered: { label: 'Yetkazildi', tone: 'good' },
  cancelled: { label: 'Bekor qilindi', tone: 'bad' },
};

// Which moves the admin is offered from each order state.
export const ORDER_NEXT = {
  pending: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
};

export const ORDER_ACTION_LABEL = {
  processing: 'Tayyorlashga olish',
  shipped: "Jo'natildi deb belgilash",
  delivered: 'Yetkazildi deb belgilash',
  cancelled: 'Bekor qilish',
};
