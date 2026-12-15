const short = (n) => (n >= 1_000_000 ? `${+(n / 1_000_000).toFixed(1)} mln` : `${Math.round(n / 1000)} ming`);

// Price bands that fit the catalogue: quartiles rounded to friendly numbers.
export function priceBands(prices) {
  const sorted = prices.filter((p) => p > 0).sort((a, b) => a - b);
  if (sorted.length < 4) return [];
  const round = (n) => {
    const step = n >= 1_000_000 ? 500_000 : n >= 100_000 ? 50_000 : 10_000;
    return Math.max(step, Math.round(n / step) * step);
  };
  const cuts = [...new Set([0.25, 0.5, 0.75].map((q) => round(sorted[Math.floor(sorted.length * q)])))].sort((a, b) => a - b);
  const bands = [];
  let from = 0;
  for (const c of cuts) {
    bands.push({ min: from, max: c, label: from === 0 ? `${short(c)}gacha` : `${short(from)} – ${short(c)}` });
    from = c;
  }
  bands.push({ min: from, max: 0, label: `${short(from)} dan qimmat` });
  return bands;
}
