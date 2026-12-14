import express from 'express';
import Certificate from '../models/Certificate.js';
import Order from '../models/Order.js';
import { protect, selfOrAdmin } from '../middleware/auth.js';

const router = express.Router();

// Public: anyone holding the certificate ID can verify it.
router.get('/:certificateId', async (req, res, next) => {
  try {
    const cert = await Certificate.findOne({ certificateId: String(req.params.certificateId) })
      .populate('craftsman', 'name shopName region bio isVerified')
      .populate('product', 'category description');
    if (!cert) return res.status(404).json({ message: 'Sertifikat topilmadi' });
    res.json(cert);
  } catch (error) {
    next(error);
  }
});

router.get('/customer/:customerId', protect, selfOrAdmin('customerId'), async (req, res, next) => {
  try {
    const orderIds = await Order.find({ customerId: req.params.customerId }).distinct('_id');
    res.json(await Certificate.find({ order: { $in: orderIds } }).sort({ createdAt: -1 }));
  } catch (error) {
    next(error);
  }
});

export default router;
