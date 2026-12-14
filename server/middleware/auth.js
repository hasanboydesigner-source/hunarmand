import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const readToken = (req) => {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7) : null;
};

const loadUser = async (token) => {
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  return User.findById(decoded.id).select('-password');
};

// Requires a valid token for an active (not banned) user.
export const protect = async (req, res, next) => {
  const token = readToken(req);
  if (!token) return res.status(401).json({ message: 'Tizimga kiring' });
  try {
    const user = await loadUser(token);
    if (!user) return res.status(401).json({ message: 'Foydalanuvchi topilmadi' });
    if (user.status === 'banned') return res.status(403).json({ message: 'Hisobingiz bloklangan' });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: 'Sessiya muddati tugagan. Qaytadan kiring' });
  }
};

// Attaches req.user when a valid token is present, otherwise continues anonymously.
export const optionalAuth = async (req, res, next) => {
  const token = readToken(req);
  if (token) {
    try {
      const user = await loadUser(token);
      if (user && user.status !== 'banned') req.user = user;
    } catch { /* anonymous */ }
  }
  next();
};

export const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ message: "Bu amal uchun ruxsatingiz yo'q" });
  }
  next();
};

// The route param (default :id) must be the current user, unless they are admin.
export const selfOrAdmin = (param = 'id') => (req, res, next) => {
  if (req.user.role === 'admin' || String(req.user._id) === String(req.params[param])) return next();
  res.status(403).json({ message: "Bu ma'lumotlarni ko'rishga ruxsatingiz yo'q" });
};

export const isOwnerOrAdmin = (user, ownerId) =>
  user.role === 'admin' || String(user._id) === String(ownerId);
