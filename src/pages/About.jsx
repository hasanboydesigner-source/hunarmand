import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import axios from 'axios';
import { API_URL } from '../data/constants';
import { Mail, Phone, MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import PageHead from '../components/PageHead';
import './About.css';

/**
 * About: what the platform is, read top to bottom. Figures come from the
 * live catalogue and are said in one sentence, not set as stat tiles; no
 * figure appears that the catalogue does not back.
 */
export default function AboutPage() {
  const { t } = useTranslation();
  const [live, setLive] = useState(null);

  useEffect(() => {
    Promise.all([axios.get(`${API_URL}/products`), axios.get(`${API_URL}/auth/craftsmen`)])
      .then(([p, c]) => {
        const products = p.data || [];
        setLive({
          makers: (c.data || []).length,
          products: products.length,
          sold: products.reduce((a, x) => a + (x.sold || 0), 0),
        });
      })
      .catch(() => setLive(null));
  }, []);

  const values = [1, 2, 3, 4].map((n) => ({ title: t(`about.val${n}_title`), desc: t(`about.val${n}_desc`) }));
  const fmt = (n) => new Intl.NumberFormat('ru-RU').format(n);

  return (
    <div className="about-page page-with-header">
      <PageHead
        title={t('about.page_title', { defaultValue: "Ustadan to'g'ridan-to'g'ri" })}
        lead={t('about.desc')}
      />

      <section className="container ab-mission">
        <div className="ab-mission-text">
          <h2>{t('about.mission_title')}</h2>
          <p>{t('about.mission_p1')}</p>
          <p>{t('about.mission_p2')}</p>
          {live && live.products > 0 && (
            <p className="ab-live">
              {t('about.live_line', { makers: fmt(live.makers), products: fmt(live.products), sold: fmt(live.sold) })}
            </p>
          )}
          <div className="ab-actions">
            <Link to="/products" className="btn btn-primary btn-lg">{t('about.view_products')}</Link>
            <Link to="/craftsmen" className="btn btn-outline btn-lg">{t('about.craftsmen')}</Link>
          </div>
        </div>
        <figure className="ab-photo ravoq">
          <img src="https://tbc-ornaments.uz/wp-content/uploads/2021/11/1O5A4035@2x-1.jpg" alt={t('about.photo_alt', { defaultValue: "Kulol ustaxonasida ish" })} loading="lazy" />
        </figure>
      </section>

      <section className="container ab-values">
        <h2>{t('about.values_title')}</h2>
        <ul>
          {values.map((v) => (
            <li key={v.title}>
              <h3>{v.title}</h3>
              <p>{v.desc}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="container ab-people">
        <div className="ab-founder">
          <h2>{t('about.team_title')}</h2>
          <div className="ab-person">
            <img src="/men.jpg" alt="" className="ab-person-photo" />
            <div>
              <p className="ab-person-name">Hasanboy Nurmuhammadov</p>
              <p className="ab-person-role">{t('about.role_ceo')}</p>
            </div>
          </div>
        </div>

        <div className="ab-contact">
          <h2>{t('about.contact_title')}</h2>
          <dl>
            <div><dt><Mail size={16} aria-hidden="true" /> {t('about.email')}</dt><dd><a href="mailto:info@hunarmand.uz">info@hunarmand.uz</a></dd></div>
            <div><dt><Phone size={16} aria-hidden="true" /> {t('about.phone')}</dt><dd><a href="tel:+998943715271">+998 94 371-52-71</a></dd></div>
            <div><dt><MapPin size={16} aria-hidden="true" /> {t('about.address')}</dt><dd>{t('about.address_val')}</dd></div>
          </dl>
          <Link to="/auth/register?role=craftsman" className="btn btn-primary btn-lg ab-join">{t('about.join_craftsman')}</Link>
        </div>
      </section>
    </div>
  );
}
