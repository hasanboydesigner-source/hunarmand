import express from 'express';
import { upload } from '../config/cloudinary.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// @route POST /api/upload  — field name "image"
router.post('/', protect, authorize('craftsman', 'admin'), upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Rasm yuklanmadi' });
  res.json({ url: req.file.path });
});

export default router;
