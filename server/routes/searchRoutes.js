import express from 'express';
import multer from 'multer';
import Product from '../models/Product.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { generate } from '../config/ai.js';

const router = express.Router();

const rateLimiter = rateLimit({ windowMs: 60_000, max: 8, message: "Juda ko'p qidiruv qildingiz. Bir daqiqadan keyin qayta urinib ko'ring." });

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 6 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, ALLOWED.includes(file.mimetype)),
});

const strip = (html) => String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

// @route   POST /api/search/visual
// Returns { results: Product[], description: string }.
router.post('/visual', rateLimiter, (req, res, next) => {
  upload.single('image')(req, res, (err) => {
    if (err?.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ message: "Rasm 6 MB dan katta bo'lmasin." });
    if (err) return next(err);
    next();
  });
}, async (req, res) => {
  if (!req.file?.buffer?.length) {
    return res.status(400).json({ message: 'JPG, PNG yoki WEBP formatidagi rasm yuklang.' });
  }

  try {
    const products = await Product.find({ status: { $ne: 'rejected' } })
      .select('_id title category material description')
      .limit(300)
      .lean();

    if (products.length === 0) return res.json({ results: [], description: '' });

    const catalogue = products.map((p) =>
      `${p._id} | ${p.title} | ${p.category || ''} | ${p.material || ''} | ${strip(p.description).slice(0, 80)}`
    ).join('\n');

    const system = `Sen hunarmandchilik do'konining vizual qidiruv yordamchisisan.
Foydalanuvchi rasm yuboradi. Rasmdagi buyumni aniqla va katalogdan unga eng o'xshash mahsulotlarni tanla.
O'xshashlik mezonlari: buyum turi, material, shakl, naqsh va rang.
Agar katalogda rostdan o'xshash narsa bo'lmasa, ids bo'sh qolsin — tasodifiy mahsulot qo'shma.

Katalog (id | nomi | kategoriya | material | ta'rif):
${catalogue}

Faqat JSON qaytar: {"description": "rasmda nima borligi, o'zbekcha, 1 qisqa gap", "ids": ["eng o'xshash id", "..."]}
ids ichida ko'pi bilan 6 ta id bo'lsin, eng o'xshashi birinchi.`;

    const result = await generate({
      system,
      messages: [{ role: 'user', text: "Shu rasmga o'xshash mahsulotlarni top." }],
      image: { base64: req.file.buffer.toString('base64'), mimeType: req.file.mimetype },
      temperature: 0.1,
      json: true,
    });

    if (!result) {
      return res.status(503).json({ message: "Rasm bo'yicha qidiruv hozir ishlamayapti. Birozdan keyin urinib ko'ring yoki so'z bilan qidiring." });
    }

    let parsed = {};
    try {
      parsed = JSON.parse(result.text.replace(/```(json)?/g, '').trim());
    } catch {
      parsed = { ids: result.text.match(/[0-9a-fA-F]{24}/g) || [] };
    }

    const known = new Set(products.map((p) => String(p._id)));
    const ids = [...new Set((Array.isArray(parsed.ids) ? parsed.ids : []).map(String))].filter((id) => known.has(id)).slice(0, 6);

    const found = ids.length
      ? await Product.find({ _id: { $in: ids } }).populate('craftsman', 'name region shopName').lean()
      : [];
    // Keep the model's ranking.
    found.sort((a, b) => ids.indexOf(String(a._id)) - ids.indexOf(String(b._id)));

    res.json({ results: found, description: typeof parsed.description === 'string' ? parsed.description.slice(0, 200) : '' });
  } catch (error) {
    console.error('[Visual Search]', error);
    res.status(500).json({ message: "Qidiruvda xatolik yuz berdi. Qayta urinib ko'ring." });
  }
});

export default router;
