import express from 'express';
import crypto from 'crypto';
import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Certificate from '../models/Certificate.js';
import { protect, authorize, selfOrAdmin, isOwnerOrAdmin } from '../middleware/auth.js';

const router = express.Router();

const STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
const PAYMENT_METHODS = ['cod', 'click', 'payme', 'uzcard', 'humo'];
const DELIVERY_METHODS = ['standard', 'express', 'pickup'];

// Keep in sync with the checkout page.
export const shippingFor = (subtotal, deliveryMethod) => {
  if (deliveryMethod === 'pickup') return 0;
  if (deliveryMethod === 'express') return 60000;
  return subtotal > 500000 ? 0 : 30000;
};

const newOrderNumber = () => `#HM-${Date.now().toString(36).toUpperCase()}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

// Return reserved stock if a later step fails.
const releaseStock = (reserved) =>
  Promise.all(reserved.map(({ id, qty }) =>
    Product.updateOne({ _id: id }, { $inc: { inStock: qty, sold: -qty } })));

// @route POST /api/orders
// Body: { customer, items: [{ product, quantity }], paymentMethod, deliveryMethod }
// Prices, titles and owners are read from the database; items are split per craftsman.
router.post('/', protect, async (req, res, next) => {
  const reserved = [];
  try {
    const { customer = {}, items, paymentMethod, deliveryMethod } = req.body;

    // Pickup orders need only who collects them; deliveries need the full address.
    const isPickup = deliveryMethod === 'pickup';
    const required = isPickup ? ['name', 'phone'] : ['name', 'phone', 'region', 'city', 'street'];
    for (const field of required) {
      if (!String(customer[field] || '').trim()) {
        return res.status(400).json({ message: isPickup ? 'Ism va telefon raqamini kiriting' : "Yetkazib berish manzilini to'liq kiriting" });
      }
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Savat bo'sh" });
    }
    const delivery = DELIVERY_METHODS.includes(deliveryMethod) ? deliveryMethod : 'standard';
    const payment = PAYMENT_METHODS.includes(paymentMethod) ? paymentMethod : 'cod';

    // Merge duplicate lines and validate quantities.
    const wanted = new Map();
    for (const item of items) {
      const id = String(item.product || '');
      const qty = Math.floor(Number(item.quantity) || 0);
      if (!mongoose.isValidObjectId(id) || qty < 1) {
        return res.status(400).json({ message: "Savatdagi mahsulot noto'g'ri" });
      }
      wanted.set(id, (wanted.get(id) || 0) + qty);
    }

    const products = await Product.find({ _id: { $in: [...wanted.keys()] } });
    if (products.length !== wanted.size) {
      return res.status(400).json({ message: 'Savatdagi ayrim mahsulotlar endi mavjud emas' });
    }

    // Reserve stock atomically, one product at a time.
    for (const product of products) {
      const qty = wanted.get(String(product._id));
      if (product.status === 'rejected') {
        await releaseStock(reserved);
        return res.status(400).json({ message: `"${product.title}" sotuvdan olingan` });
      }
      const ok = await Product.updateOne(
        { _id: product._id, inStock: { $gte: qty } },
        { $inc: { inStock: -qty, sold: qty } },
      );
      if (!ok.modifiedCount) {
        await releaseStock(reserved);
        return res.status(409).json({ message: `"${product.title}" dan omborda ${product.inStock} ta qoldi` });
      }
      reserved.push({ id: product._id, qty });
    }

    // Group by craftsman.
    const groups = new Map();
    for (const product of products) {
      const key = String(product.craftsman);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push({
        product: product._id,
        title: product.title,
        image: product.image,
        price: product.price,
        quantity: wanted.get(String(product._id)),
      });
    }

    const grandSubtotal = products.reduce((s, p) => s + p.price * wanted.get(String(p._id)), 0);
    const shipping = shippingFor(grandSubtotal, delivery);
    const cleanCustomer = Object.fromEntries(
      ['name', 'phone', 'region', 'city', 'street'].map((k) => [k, String(customer[k] || '').trim() || (isPickup ? "O'zi olib ketadi" : '')]),
    );
    cleanCustomer.note = String(customer.note || '').trim().slice(0, 300);

    const docs = [...groups.entries()].map(([craftsmanId, lines], index) => {
      const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0);
      const shippingCost = index === 0 ? shipping : 0;
      return {
        orderNumber: newOrderNumber(),
        customer: cleanCustomer,
        customerId: req.user._id,
        items: lines,
        craftsmanId,
        subtotal,
        shippingCost,
        totalAmount: subtotal + shippingCost,
        paymentMethod: payment,
        deliveryMethod: delivery,
        status: 'pending',
      };
    });

    const created = await Order.insertMany(docs);
    res.status(201).json({ orders: created, subtotal: grandSubtotal, shipping, total: grandSubtotal + shipping });
  } catch (error) {
    await releaseStock(reserved).catch(() => {});
    next(error);
  }
});

// @route GET /api/orders/craftsman/:id
router.get('/craftsman/:id', protect, selfOrAdmin(), async (req, res, next) => {
  try {
    res.json(await Order.find({ craftsmanId: req.params.id }).sort({ createdAt: -1 }));
  } catch (error) {
    next(error);
  }
});

// @route GET /api/orders/customer/:id
router.get('/customer/:id', protect, selfOrAdmin(), async (req, res, next) => {
  try {
    res.json(await Order.find({ customerId: req.params.id }).sort({ createdAt: -1 }));
  } catch (error) {
    next(error);
  }
});

// @route GET /api/orders — admin only
router.get('/', protect, authorize('admin'), async (req, res, next) => {
  try {
    res.json(await Order.find({}).sort({ createdAt: -1 }));
  } catch (error) {
    next(error);
  }
});

// @route PUT /api/orders/:id/status
// Craftsman who owns the order or admin may move it forward; the customer may cancel while pending.
router.put('/:id/status', protect, async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!STATUSES.includes(status)) return res.status(400).json({ message: "Noto'g'ri holat" });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Buyurtma topilmadi' });

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Buyurtma topilmadi' });

    const isSeller = isOwnerOrAdmin(req.user, order.craftsmanId);
    const isBuyerCancelling = String(order.customerId) === String(req.user._id)
      && status === 'cancelled' && order.status === 'pending';
    if (!isSeller && !isBuyerCancelling) {
      return res.status(403).json({ message: "Bu buyurtmani o'zgartirishga ruxsatingiz yo'q" });
    }
    if (order.status === 'cancelled' || (order.status === 'delivered' && req.user.role !== 'admin')) {
      return res.status(400).json({ message: "Yakunlangan buyurtma holatini o'zgartirib bo'lmaydi" });
    }

    const oldStatus = order.status;
    order.status = status;
    const updated = await order.save();

    if (status === 'cancelled' && oldStatus !== 'cancelled') {
      await releaseStock(order.items.map((i) => ({ id: i.product, qty: i.quantity })));
    }

    if (status === 'delivered' && oldStatus !== 'delivered') {
      for (const item of order.items) {
        if (!item.product) continue;
        const exists = await Certificate.exists({ order: order._id, product: item.product });
        if (exists) continue;
        await Certificate.create({
          certificateId: `EHN-${new Date().getFullYear()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
          order: order._id,
          orderItemTitle: item.title,
          orderItemImage: item.image,
          product: item.product,
          craftsman: order.craftsmanId,
          ownerName: order.customer.name,
        });
      }
    }

    res.json(updated);
  } catch (error) {
    next(error);
  }
});

export default router;
