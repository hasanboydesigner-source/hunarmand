import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { protect, selfOrAdmin } from '../middleware/auth.js';
import { rateLimit } from '../middleware/rateLimit.js';

const router = express.Router();

const authLimiter = rateLimit({ windowMs: 15 * 60_000, max: 20, message: "Juda ko'p urinish. 15 daqiqadan so'ng qayta urinib ko'ring." });
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PUBLIC_ROLES = ['customer', 'craftsman'];

const generateToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });

const toClient = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone,
  region: user.region,
  specialty: user.specialty,
  bio: user.bio,
  shopName: user.shopName,
  whatsapp: user.whatsapp,
  yearsExp: user.yearsExp,
  isVerified: user.isVerified,
});

// Public craftsman profile: no email or other private contact data.
const PUBLIC_CRAFTSMAN_FIELDS = 'name role region specialty bio yearsExp shopName whatsapp isVerified createdAt';

// @route POST /api/auth/register
router.post('/register', authLimiter, async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const role = PUBLIC_ROLES.includes(req.body.role) ? req.body.role : 'customer';
    const { phone, region } = req.body;

    if (name.length < 2) return res.status(400).json({ message: 'Ismingizni kiriting' });
    if (!EMAIL_RE.test(email)) return res.status(400).json({ message: "Email manzili noto'g'ri" });
    if (password.length < 6) return res.status(400).json({ message: "Parol kamida 6 ta belgidan iborat bo'lsin" });

    if (await User.findOne({ email })) {
      return res.status(400).json({ message: "Bu email bilan avval ro'yxatdan o'tilgan" });
    }

    const user = await User.create({
      name,
      email,
      password: await bcrypt.hash(password, 10),
      role,
      phone,
      region,
      isVerified: false,
      shopName: role === 'craftsman' ? `${name} ustaxonasi` : undefined,
    });

    res.status(201).json({ ...toClient(user), token: generateToken(user._id) });
  } catch (error) {
    next(error);
  }
});

// @route POST /api/auth/login
router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const user = await User.findOne({ email: new RegExp(`^${email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: "Email yoki parol noto'g'ri" });
    }
    if (user.status === 'banned') {
      return res.status(403).json({ message: 'Hisobingiz bloklangan. Administrator bilan bog\'laning' });
    }
    res.json({ ...toClient(user), token: generateToken(user._id) });
  } catch (error) {
    next(error);
  }
});

// @route GET /api/auth/me
router.get('/me', protect, (req, res) => res.json(toClient(req.user)));

// @route GET /api/auth/craftsmen
router.get('/craftsmen', async (req, res, next) => {
  try {
    const craftsmen = await User.find({ role: { $in: ['craftsman', 'admin'] }, status: { $ne: 'banned' } })
      .select(PUBLIC_CRAFTSMAN_FIELDS);
    res.json(craftsmen);
  } catch (error) {
    next(error);
  }
});

// @route GET /api/auth/craftsmen/:id
router.get('/craftsmen/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Hunarmand topilmadi' });
    }
    const craftsman = await User.findById(req.params.id).select(`${PUBLIC_CRAFTSMAN_FIELDS} status`);
    if (!craftsman || !['craftsman', 'admin'].includes(craftsman.role) || craftsman.status === 'banned') {
      return res.status(404).json({ message: 'Hunarmand topilmadi' });
    }
    res.json(craftsman);
  } catch (error) {
    next(error);
  }
});

// @route GET /api/auth/users/:id  (self or admin)
router.get('/users/:id', protect, selfOrAdmin(), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Foydalanuvchi topilmadi' });
    }
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ message: 'Foydalanuvchi topilmadi' });
    res.json(user);
  } catch (error) {
    next(error);
  }
});

// @route PUT /api/auth/profile  (always the signed-in user)
router.put('/profile', protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    const { name, email, phone, region, specialty, bio, shopName, whatsapp, yearsExp } = req.body;

    if (email !== undefined && email !== user.email) {
      const normalized = String(email).trim().toLowerCase();
      if (!EMAIL_RE.test(normalized)) return res.status(400).json({ message: "Email manzili noto'g'ri" });
      if (await User.exists({ email: normalized, _id: { $ne: user._id } })) {
        return res.status(400).json({ message: 'Bu email boshqa hisobda ishlatilgan' });
      }
      user.email = normalized;
    }
    if (name) user.name = String(name).trim();
    if (phone !== undefined) user.phone = phone;
    if (region !== undefined) user.region = region;
    if (specialty !== undefined) user.specialty = specialty;
    if (bio !== undefined) user.bio = bio;
    if (shopName !== undefined) user.shopName = shopName;
    if (whatsapp !== undefined) user.whatsapp = whatsapp;
    if (yearsExp !== undefined && yearsExp !== '') user.yearsExp = Math.max(0, Number(yearsExp) || 0);

    const updated = await user.save();
    res.json(toClient(updated));
  } catch (error) {
    next(error);
  }
});

export default router;
