import { ImagePlus, X, Loader2 } from 'lucide-react';
import Modal from '../Modal';
import { CATEGORIES, findCategory } from '../../data/constants';
import './DashboardModals.css';

/**
 * Add / edit product form used by the craftsman dashboard.
 * State lives in the page (productForm); this only renders and reports changes.
 */
export default function ProductFormModal({ editing, form, setForm, onSubmit, onClose, onUpload, uploading, saving = false }) {
  const images = form.images?.length ? form.images : form.image ? [form.image] : [];
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  // Older products stored a label ("Misgarlik"); keep the select on the right option either way.
  const categoryValue = findCategory(form.category)?.label || form.category;

  const removeImage = (idx) => {
    const next = images.filter((_, i) => i !== idx);
    setForm({ ...form, images: next, image: next[0] || '' });
  };
  const makeCover = (idx) => {
    if (idx === 0) return;
    const next = [images[idx], ...images.filter((_, i) => i !== idx)];
    setForm({ ...form, images: next, image: next[0] });
  };

  const noImage = images.length === 0;

  return (
    <Modal
      size="lg"
      title={editing ? 'Mahsulotni tahrirlash' : "Yangi mahsulot"}
      description={editing ? "O'zgarishlar saqlangandan keyin katalogda ko'rinadi." : "Yangi mahsulot moderatsiyadan o'tgach katalogga chiqadi."}
      onClose={onClose}
      busy={saving}
      footer={(
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={saving}>Bekor qilish</button>
          <button type="submit" form="product-form" className="btn btn-primary" disabled={uploading || saving || noImage}>
            {saving ? <Loader2 size={16} className="spin" /> : null}
            {editing ? "O'zgarishlarni saqlash" : "Mahsulotni qo'shish"}
          </button>
        </>
      )}
    >
      <form id="product-form" onSubmit={onSubmit}>
        <p className="modal-section-title">Rasmlar</p>
        <div className="pf-images">
          {images.map((img, idx) => (
            <figure key={img + idx} className={`pf-thumb ${idx === 0 ? 'is-cover' : ''}`}>
              <button type="button" className="pf-thumb-img" onClick={() => makeCover(idx)} title={idx === 0 ? 'Asosiy rasm' : 'Asosiy rasm qilish'} aria-label={idx === 0 ? 'Asosiy rasm' : `${idx + 1}-rasmni asosiy qilish`}>
                <img src={img} alt="" />
              </button>
              {idx === 0 && <figcaption>Asosiy</figcaption>}
              <button type="button" className="pf-thumb-x" onClick={() => removeImage(idx)} aria-label={`${idx + 1}-rasmni o'chirish`}>
                <X size={12} />
              </button>
            </figure>
          ))}
          <label className={`pf-add ${uploading ? 'is-busy' : ''}`}>
            {uploading ? <Loader2 size={20} className="spin" /> : <ImagePlus size={20} />}
            <span>{uploading ? 'Yuklanmoqda…' : "Rasm qo'shish"}</span>
            <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={onUpload} disabled={uploading} />
          </label>
        </div>
        <p className="modal-hint">
          {noImage ? "Kamida bitta rasm kerak. " : ''}Birinchi rasm katalogda ko'rinadi — boshqasini asosiy qilish uchun ustiga bosing.
        </p>

        <p className="modal-section-title">Asosiy ma'lumot</p>
        <div className="modal-grid">
          <div className="form-group span-2">
            <label className="form-label" htmlFor="pf-title">Nomi *</label>
            <input id="pf-title" data-autofocus className="form-input" value={form.title} onChange={set('title')} maxLength={120} required placeholder="Masalan: Rishton lagan, ko'k naqshli" />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="pf-category">Hunar turi *</label>
            <select id="pf-category" className="form-input form-select" value={categoryValue} onChange={set('category')} required>
              {CATEGORIES.map((c) => <option key={c.id} value={c.label}>{c.label}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="pf-sku">Artikul</label>
            <input id="pf-sku" className="form-input" value={form.sku} onChange={set('sku')} placeholder="Masalan: CP-010" />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="pf-price">Narxi, so'm *</label>
            <input id="pf-price" type="number" inputMode="numeric" min="1000" step="1000" className="form-input" value={form.price} onChange={set('price')} required />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="pf-stock">Omborda, dona *</label>
            <input id="pf-stock" type="number" inputMode="numeric" min="0" step="1" className="form-input" value={form.inStock} onChange={set('inStock')} required />
          </div>
        </div>

        <p className="modal-section-title">Tafsilotlar</p>
        <div className="modal-grid">
          <div className="form-group">
            <label className="form-label" htmlFor="pf-material">Material</label>
            <input id="pf-material" className="form-input" value={form.material} onChange={set('material')} placeholder="Masalan: mis, kumush" />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="pf-prep">Tayyorlash muddati</label>
            <input id="pf-prep" className="form-input" value={form.preparationTime} onChange={set('preparationTime')} placeholder="Masalan: 2 hafta" />
          </div>
          <div className="form-group span-2">
            <label className="form-label" htmlFor="pf-desc">Tavsif</label>
            <textarea id="pf-desc" className="form-input" rows={4} value={form.description} onChange={set('description')} placeholder="Qanday yasalgan, o'lchami, parvarishi — xaridor bilishi kerak bo'lgan hamma narsa." />
          </div>
        </div>
      </form>
    </Modal>
  );
}
