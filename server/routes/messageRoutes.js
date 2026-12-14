import express from 'express';
import mongoose from 'mongoose';
import Message from '../models/Message.js';
import User from '../models/User.js';
import { protect, selfOrAdmin } from '../middleware/auth.js';
import { rateLimit } from '../middleware/rateLimit.js';

const router = express.Router();
const sendLimiter = rateLimit({ windowMs: 60_000, max: 20, message: "Juda tez yozyapsiz. Bir daqiqadan so'ng davom eting." });

// @route POST /api/messages — sender is always the signed-in user
router.post('/', protect, sendLimiter, async (req, res, next) => {
  try {
    const text = String(req.body.text || '').trim().slice(0, 2000);
    const { receiverId, productId } = req.body;
    if (!text || !mongoose.isValidObjectId(receiverId)) {
      return res.status(400).json({ message: 'Xabar matni va qabul qiluvchi kerak' });
    }
    if (String(receiverId) === String(req.user._id)) {
      return res.status(400).json({ message: "O'zingizga xabar yubora olmaysiz" });
    }
    if (!(await User.exists({ _id: receiverId }))) {
      return res.status(404).json({ message: 'Qabul qiluvchi topilmadi' });
    }

    const saved = await Message.create({
      sender: req.user.name,
      senderId: String(req.user._id),
      receiverId: String(receiverId),
      text,
      productId: mongoose.isValidObjectId(productId) ? productId : undefined,
    });
    res.status(201).json(saved);
  } catch (error) {
    next(error);
  }
});

const conversationFor = async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const messages = await Message.find({ $or: [{ receiverId: id }, { senderId: id }] }).sort({ createdAt: -1 });
    res.json(messages);
  } catch (error) {
    next(error);
  }
};

// Both directions for one user (craftsman dashboard / customer profile).
router.get('/craftsman/:id', protect, selfOrAdmin(), conversationFor);
router.get('/customer/:id', protect, selfOrAdmin(), conversationFor);

// @route PUT /api/messages/:id/read — only the receiver
router.put('/:id/read', protect, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Xabar topilmadi' });
    const message = await Message.findById(req.params.id);
    if (!message) return res.status(404).json({ message: 'Xabar topilmadi' });
    if (message.receiverId !== String(req.user._id)) {
      return res.status(403).json({ message: "Ruxsat yo'q" });
    }
    message.isRead = true;
    res.json(await message.save());
  } catch (error) {
    next(error);
  }
});

export default router;
