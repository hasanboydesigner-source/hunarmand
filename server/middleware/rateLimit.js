// Small in-memory sliding-window limiter (per process, per IP).
export const rateLimit = ({ windowMs = 60_000, max = 30, message = "Juda ko'p so'rov. Birozdan so'ng urinib ko'ring." } = {}) => {
  const hits = new Map();
  setInterval(() => {
    const now = Date.now();
    for (const [key, list] of hits) {
      const fresh = list.filter((t) => now - t < windowMs);
      if (fresh.length) hits.set(key, fresh); else hits.delete(key);
    }
  }, windowMs).unref();

  return (req, res, next) => {
    const key = req.ip;
    const now = Date.now();
    const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (list.length >= max) return res.status(429).json({ message });
    list.push(now);
    hits.set(key, list);
    next();
  };
};
