import { CATEGORIES, toCategoryId } from './constants';

/* Each craft wears one of the palette's four glazes, in the fixed rotation
   the home page's craft row uses, so a colour means the same craft wherever
   it appears (craft row, product cards, product page). */
export const GLAZES = ['var(--lojuvard)', 'var(--firuza)', 'var(--anor)', 'var(--zar)'];

export function craftGlaze(category) {
  const i = CATEGORIES.findIndex((c) => c.id === toCategoryId(category));
  return i < 0 ? 'var(--siyoh-3)' : GLAZES[i % GLAZES.length];
}

/** "380 000 so'm": grouped with narrow no-break spaces, as Uzbek prices are written. */
export function formatSum(n) {
  const grouped = Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
  return `${grouped}\u00a0so'm`;
}
