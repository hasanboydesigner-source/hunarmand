import express from 'express';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import { protect, authorize, isOwnerOrAdmin } from '../middleware/auth.js';

const router = express.Router();

const CRAFTSMAN_PUBLIC = 'name region shopName isVerified whatsapp';
const EDITABLE = ['title', 'description', 'price', 'inStock', 'category', 'image', 'images', 'sku', 'preparationTime', 'material', 'model3DUrl'];

const validId = (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Mahsulot topilmadi' });
  next();
};

const pickEditable = (body) => {
  const out = {};
  for (const key of EDITABLE) if (body[key] !== undefined) out[key] = body[key];
  if (out.price !== undefined) out.price = Math.max(0, Number(out.price) || 0);
  if (out.inStock !== undefined) out.inStock = Math.max(0, Math.floor(Number(out.inStock) || 0));
  if (out.title !== undefined) out.title = String(out.title).trim();
  return out;
};

const recalcRating = (product) => {
  product.reviewCount = product.reviews.length;
  product.rating = product.reviews.length
    ? product.reviews.reduce((acc, r) => acc + r.rating, 0) / product.reviews.length
    : 0;
};

// @route GET /api/products  — public catalogue (rejected items hidden)
// ?craftsman=<id> narrows the list; the owner (or admin) also sees their rejected items.
router.get('/', async (req, res, next) => {
  try {
    const filter = { status: { $ne: 'rejected' } };
    if (req.query.craftsman && mongoose.isValidObjectId(req.query.craftsman)) {
      filter.craftsman = req.query.craftsman;
    }
    const products = await Product.find(filter)
      .sort({ createdAt: -1 })
      .populate('craftsman', CRAFTSMAN_PUBLIC)
      .lean();
    res.json(products);
  } catch (error) {
    next(error);
  }
});

// @route GET /api/products/mine — everything the signed-in craftsman owns, any status
router.get('/mine', protect, authorize('craftsman', 'admin'), async (req, res, next) => {
  try {
    const products = await Product.find({ craftsman: req.user._id })
      .sort({ createdAt: -1 })
      .populate('craftsman', CRAFTSMAN_PUBLIC);
    res.json(products);
  } catch (error) {
    next(error);
  }
});

// @route GET /api/products/:id
router.get('/:id', validId, async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).populate('craftsman', CRAFTSMAN_PUBLIC);
    if (!product || product.status === 'rejected') return res.status(404).json({ message: 'Mahsulot topilmadi' });
    res.json(product);
  } catch (error) {
    next(error);
  }
});

// @route POST /api/products/:id/view
router.post('/:id/view', validId, async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } }, { new: true }).select('views');
    if (!product) return res.status(404).json({ message: 'Mahsulot topilmadi' });
    res.json({ views: product.views });
  } catch (error) {
    next(error);
  }
});

// @route POST /api/products — craftsman creates a product owned by themself
router.post('/', protect, authorize('craftsman', 'admin'), async (req, res, next) => {
  try {
    const data = pickEditable(req.body);
    if (!data.title || data.price === undefined || !data.category || !data.image) {
      return res.status(400).json({ message: "Nomi, narxi, kategoriyasi va rasmi bo'lishi shart" });
    }
    const product = await Product.create({
      ...data,
      images: data.images?.length ? data.images : [data.image],
      craftsman: req.user._id,
      status: req.user.role === 'admin' ? 'approved' : 'pending',
    });
    await product.populate('craftsman', CRAFTSMAN_PUBLIC);
    res.status(201).json(product);
  } catch (error) {
    next(error);
  }
});

// @route PUT /api/products/:id — owner or admin
router.put('/:id', protect, validId, async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Mahsulot topilmadi' });
    if (!isOwnerOrAdmin(req.user, product.craftsman)) {
      return res.status(403).json({ message: "Bu mahsulotni tahrirlashga ruxsatingiz yo'q" });
    }
    Object.assign(product, pickEditable(req.body));
    // An edited rejected product goes back to moderation.
    if (product.status === 'rejected' && req.user.role !== 'admin') {
      product.status = 'pending';
      product.rejectReason = undefined;
    }
    const updated = await product.save();
    await updated.populate('craftsman', CRAFTSMAN_PUBLIC);
    res.json(updated);
  } catch (error) {
    next(error);
  }
});

// @route DELETE /api/products/:id — owner or admin
router.delete('/:id', protect, validId, async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Mahsulot topilmadi' });
    if (!isOwnerOrAdmin(req.user, product.craftsman)) {
      return res.status(403).json({ message: "Bu mahsulotni o'chirishga ruxsatingiz yo'q" });
    }
    await product.deleteOne();
    res.json({ message: "Mahsulot o'chirildi" });
  } catch (error) {
    next(error);
  }
});

// @route POST /api/products/:id/reviews — one review per signed-in user
router.post('/:id/reviews', protect, validId, async (req, res, next) => {
  try {
    const rating = Math.round(Number(req.body.rating));
    const text = String(req.body.text || '').trim();
    if (!(rating >= 1 && rating <= 5)) return res.status(400).json({ message: "Baho 1 dan 5 gacha bo'lsin" });
    if (text.length < 3) return res.status(400).json({ message: 'Sharh matnini yozing' });

    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Mahsulot topilmadi' });
    if (String(product.craftsman) === String(req.user._id)) {
      return res.status(400).json({ message: "O'z mahsulotingizga sharh qoldira olmaysiz" });
    }
    if (product.reviews.some((r) => String(r.userId) === String(req.user._id))) {
      return res.status(400).json({ message: 'Siz bu mahsulotga allaqachon sharh qoldirgansiz' });
    }

    product.reviews.push({ author: req.user.name, userId: req.user._id, rating, text });
    recalcRating(product);
    await product.save();
    res.status(201).json(product.reviews[product.reviews.length - 1]);
  } catch (error) {
    next(error);
  }
});

// @route POST /api/products/:id/reviews/:reviewId/reply — product owner or admin
router.post('/:id/reviews/:reviewId/reply', protect, validId, async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Mahsulot topilmadi' });
    if (!isOwnerOrAdmin(req.user, product.craftsman)) {
      return res.status(403).json({ message: "Javob yozishga ruxsatingiz yo'q" });
    }
    const review = product.reviews.id(req.params.reviewId);
    if (!review) return res.status(404).json({ message: 'Sharh topilmadi' });
    review.reply = String(req.body.text || '').trim();
    await product.save();
    res.json(review);
  } catch (error) {
    next(error);
  }
});

export default router;
