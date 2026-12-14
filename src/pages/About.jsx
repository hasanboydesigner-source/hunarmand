import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import axios from 'axios';
import { API_URL } from '../data/constants';
import { ShieldCheck, Users, Globe, Heart, MapPin, Mail, Phone, ArrowRight, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import './About.css';

export default function AboutPage() {
  const { t } = useTranslation();
  const [live, setLive] = useState(null);

  // Figures come from the live catalogue, never from hard-coded numbers.
  useEffect(() => {
    Promise.all([axios.get(`${API_URL}/products`), axios.get(`${API_URL}/auth/craftsmen`)])
      .then(([p, c]) => {
        const products = p.data || [];
        const reviewed = products.filter((x) => x.reviewCount > 0);
        const avg = reviewed.length ? reviewed.reduce((a, x) => a + x.rating, 0) / reviewed.length : null;
        setLive({
          makers: (c.data || []).length,
          products: products.length,
          sold: products.reduce((a, x) => a + (x.sold || 0), 0),
          rating: avg,
        });
      })
      .catch(() => setLive(null));
  }, []);

  const TEAM = [
    { name: 'Hasanboy Nurmuhammadov', role: t('about.role_ceo'), img: '/men.jpg', region: 'Namangan' },
  ];

  const VALUES = [
    { icon: <ShieldCheck size={24} />, title: t('about.val1_title'), desc: t('about.val1_desc') },
    { icon: <Heart size={24} />, title: t('about.val2_title'), desc: t('about.val2_desc') },
    { icon: <Users size={24} />, title: t('about.val3_title'), desc: t('about.val3_desc') },
    { icon: <Globe size={24} />, title: t('about.val4_title'), desc: t('about.val4_desc') },
  ];

  const fmt = (n) => new Intl.NumberFormat('uz-UZ').format(n);
  const STATS = live ? [
    { value: fmt(live.makers), label: t('about.stat1') },
    { value: fmt(live.products), label: t('about.stat2') },
    { value: fmt(live.sold), label: t('about.stat3') },
    ...(live.rating ? [{ value: live.rating.toFixed(1), label: t('about.stat4'), suffix: '★' }] : []),
  ] : [];

  return (
    <div className="about-page page-with-header">

      {/* Hero */}
      <section className="about-hero">
        <div className="about-hero-bg" />
        <div className="container about-hero-content">
          <span className="eyebrow">{t('about.story')}</span>
          <h1>E-Hunarmand</h1>
          <p>{t('about.desc')}</p>
          <div className="about-hero-actions">
            <Link to="/products" className="btn btn-primary">{t('about.view_products')} <ArrowRight size={15} /></Link>
            <Link to="/craftsmen" className="btn btn-ghost btn-outline-white">{t('about.craftsmen')} <ArrowRight size={15} /></Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      {STATS.length > 0 && <section className="about-stats">
        <div className="container about-stats-grid">
          {STATS.map(s => (
            <div key={s.label} className="about-stat-card">
              <strong>{s.value}{s.suffix}</strong>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </section>}

      {/* Mission */}
      <section className="about-mission pattern-bg-about">
        <div className="container about-mission-inner">
          <div className="about-mission-text">
            <span className="eyebrow">{t('about.mission_eyebrow')}</span>
            <h2>{t('about.mission_title')}</h2>
            <p>
              {t('about.mission_p1')}
            </p>
            <p>
              {t('about.mission_p2')}
            </p>
            <Link to="/craftsmen" className="btn btn-primary btn-sm">{t('about.find_craftsmen')} <ArrowRight size={14} /></Link>
          </div>
          <div className="about-mission-img">
            <img src="https://tbc-ornaments.uz/wp-content/uploads/2021/11/1O5A4035@2x-1.jpg" alt="Pottery craftsman at work" />
            <div className="about-mission-badge">
              <Star size={16} fill="var(--zar)" color="var(--zar)" />
              <strong>4.9</strong>
              <span>12,000+ {t('about.buyer_score')}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="about-values">
        <div className="container">
          <div className="section-header-center">
            <span className="eyebrow">{t('about.values_eyebrow')}</span>
            <h2>{t('about.values_title')}</h2>
          </div>
          <div className="about-values-grid">
            {VALUES.map(v => (
              <div key={v.title} className="about-value-card">
                <div className="about-value-icon">{v.icon}</div>
                <h3>{v.title}</h3>
                <p>{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="about-team">
        <div className="container">
          <div className="section-header-center">
            <span className="eyebrow">{t('about.team_eyebrow')}</span>
            <h2>{t('about.team_title')}</h2>
          </div>
          <div className="about-team-grid">
            {TEAM.map(m => (
              <div key={m.name} className="about-team-card">
                <img src={m.img} alt={m.name} className="about-team-img" />
                <h3>{m.name}</h3>
                <p className="about-team-role">{m.role}</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '12px', alignItems: 'center' }}>
                  <span className="about-team-region" style={{ margin: 0 }}><Phone size={12} /> +998 94 371-52-71</span>
                  <span className="about-team-region" style={{ margin: 0, textAlign: 'center' }}><MapPin size={12} /> Namangan viloyati, Chust tumani</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact */}
      <section className="about-contact">
        <div className="container about-contact-inner">
          <div className="section-header-center">
            <span className="eyebrow">{t('about.contact_eyebrow')}</span>
            <h2>{t('about.contact_title')}</h2>
          </div>
          <div className="about-contact-grid">
            <div className="about-contact-card">
              <Mail size={22} />
              <h4>{t('about.email')}</h4>
              <p>
                <a href="mailto:info@hunarmand.uz" style={{ color: 'inherit', textDecoration: 'none' }}>
                  info@hunarmand.uz
                </a>
              </p>
            </div>
            <div className="about-contact-card">
              <Phone size={22} />
              <h4>{t('about.phone')}</h4>
              <p>
                <a href="tel:+998943715271" style={{ color: 'inherit', textDecoration: 'none' }}>
                  +998 94 371-52-71
                </a>
              </p>
            </div>
            <div className="about-contact-card">
              <MapPin size={22} />
              <h4>{t('about.address')}</h4>
              <p>{t('about.address_val')}</p>
            </div>
          </div>
          <div className="about-cta">
            <Link to="/auth/register" className="btn btn-primary">{t('about.join_craftsman')} <ArrowRight size={15} /></Link>
          </div>
        </div>
      </section>
    </div>
  );
}
