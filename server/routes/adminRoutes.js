import express from 'express';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import { protectAdmin } from '../middleware/adminMiddleware.js';

const router = express.Router();
router.use(protectAdmin);

router.param('id', (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) return res.status(404).json({ message: 'Topilmadi' });
  next();
});

// @route GET /api/admin/stats
router.get('/stats', async (req, res, next) => {
  try {
    const [users, products, orders, revenueAgg, pendingProducts] = await Promise.all([
      User.countDocuments(),
      Product.countDocuments(),
      Order.countDocuments(),
      Order.aggregate([{ $match: { status: { $ne: 'cancelled' } } }, { $group: { _id: null, sum: { $sum: '$totalAmount' } } }]),
      Product.countDocuments({ status: 'pending' }),
    ]);
    res.json({ users, products, orders, revenue: revenueAgg[0]?.sum || 0, pendingProducts });
  } catch (error) {
    next(error);
  }
});

// @route GET /api/admin/users
router.get('/users', async (req, res, next) => {
  try {
    res.json(await User.find().select('-password').sort({ createdAt: -1 }));
  } catch (error) {
    next(error);
  }
});

// @route PUT /api/admin/users/:id/verify — toggle the trust badge
router.put('/users/:id/verify', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'Foydalanuvchi topilmadi' });
    user.isVerified = !user.isVerified;
    await user.save();
    res.json({ message: user.isVerified ? 'Hunarmand tasdiqlandi' : 'Tasdiq bekor qilindi', isVerified: user.isVerified });
  } catch (error) {
    next(error);
  }
});

// @route PUT /api/admin/users/:id/status — ban / unban
router.put('/users/:id/status', async (req, res, next) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ message: "O'zingizni bloklay olmaysiz" });
    }
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'Foydalanuvchi topilmadi' });
    user.status = user.status === 'banned' ? 'active' : 'banned';
    await user.save();
    res.json({ message: `Foydalanuvchi holati: ${user.status}`, status: user.status });
  } catch (error) {
    next(error);
  }
});

// @route GET /api/admin/products — every status
router.get('/products', async (req, res, next) => {
  try {
    res.json(await Product.find().populate('craftsman', 'name email shopName').sort({ createdAt: -1 }));
  } catch (error) {
    next(error);
  }
});

// @route PUT /api/admin/products/:id/status — { status: 'approved' | 'rejected' | 'pending', reason? }
router.put('/products/:id/status', async (req, res, next) => {
  try {
    const { status, reason } = req.body;
    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({ message: "Noto'g'ri holat" });
    }
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Mahsulot topilmadi' });
    product.status = status;
    product.rejectReason = status === 'rejected' ? String(reason || '').trim() || undefined : undefined;
    await product.save();
    res.json({ _id: product._id, status: product.status, rejectReason: product.rejectReason });
  } catch (error) {
    next(error);
  }
});

// @route DELETE /api/admin/products/:id
router.delete('/products/:id', async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: 'Mahsulot topilmadi' });
    res.json({ message: "Mahsulot o'chirildi" });
  } catch (error) {
    next(error);
  }
});

export default router;
