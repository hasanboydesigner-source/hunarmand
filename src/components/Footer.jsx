import { Link } from 'react-router-dom';
import { useRef } from 'react';
import { MapPin, Phone, Mail } from 'lucide-react';
import { FaInstagram, FaTelegram } from 'react-icons/fa6';
import { useTranslation } from 'react-i18next';
import { CATEGORIES } from '../data/constants';
import BrandMark from './BrandMark';
import { useScrollScene } from '../motion/scroll';
import { weaveIn } from '../motion/weave';
import './Footer.css';

export default function Footer() {
  const { t, i18n } = useTranslation();
  const year = new Date().getFullYear();
  const label = (c) => (i18n.language === 'ru' ? c.labelRu : c.label);

  // The footer seam is woven in once, when it first comes into view.
  const bandRef = useRef(null);
  useScrollScene(() => {
    weaveIn(bandRef.current, { scrollTrigger: { trigger: bandRef.current, start: 'top bottom-=24', once: true } });
  });

  return (
    <footer className="site-footer">
      <div className="abr-band" ref={bandRef} />
      <div className="container footer-main">
        <div className="footer-brand">
          <Link to="/" className="footer-logo" aria-label="E-Hunarmand">
            <BrandMark />
          </Link>
          <p className="footer-desc">{t('footer.desc')}</p>
          <div className="footer-socials">
            <a href="https://t.me/" target="_blank" rel="noopener noreferrer" className="social-icon" aria-label="Telegram"><FaTelegram size={18} /></a>
            <a href="https://instagram.com/" target="_blank" rel="noopener noreferrer" className="social-icon" aria-label="Instagram"><FaInstagram size={18} /></a>
          </div>
        </div>

        <nav className="footer-links-group" aria-label={t('nav.categories')}>
          <h4>{t('nav.categories')}</h4>
          <ul>
            {CATEGORIES.slice(0, 6).map((c) => (
              <li key={c.id}><Link to={`/products?category=${c.id}`}>{label(c)}</Link></li>
            ))}
          </ul>
        </nav>

        <nav className="footer-links-group" aria-label={t('footer.links')}>
          <h4>{t('footer.links')}</h4>
          <ul>
            <li><Link to="/about">{t('nav.about')}</Link></li>
            <li><Link to="/craftsmen">{t('nav.craftsmen')}</Link></li>
            <li><Link to="/auth/register?role=craftsman">{t('footer.become_craftsman')}</Link></li>
            <li><Link to="/terms">{t('footer.terms')}</Link></li>
            <li><Link to="/privacy">{t('footer.privacy')}</Link></li>
          </ul>
        </nav>

        <div className="footer-links-group">
          <h4>{t('footer.contact')}</h4>
          <ul>
            <li className="contact-item"><MapPin size={15} /><span>Namangan viloyati, Chust tumani</span></li>
            <li className="contact-item"><Phone size={15} /><a href="tel:+998943715271">+998 94 371-52-71</a></li>
            <li className="contact-item"><Mail size={15} /><a href="mailto:info@hunarmand.uz">info@hunarmand.uz</a></li>
          </ul>
          <div className="payment-badges" aria-label="To'lov usullari">
            {['Payme', 'Click', 'Uzcard', 'Humo'].map((p) => <span key={p} className="pay-badge">{p}</span>)}
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <p>© {year} E-Hunarmand. {t('footer.rights')}</p>
        </div>
      </div>
    </footer>
  );
}
