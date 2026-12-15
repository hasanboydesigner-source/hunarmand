import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORIES, API_URL, toCategoryId } from '../data/constants';
import { craftGlaze } from '../data/craft';
import CategoryIcon from '../components/CategoryIcon';
import PageHead from '../components/PageHead';
import axios from 'axios';
import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import './Categories.css';

// Photographs of each craft at work; the catalogue's own photo stands in
// where none is set.
const CRAFT_PHOTOS = {
  keramika: 'https://holiday-golightly.com/wp-content/uploads/2023/08/DSC0207-1024x683.jpg',
  gilam: 'https://central-asia.guide/wp-content/uploads/2024/12/Uzbek-carpet-veawing-1024x682.jpg',
  zargarlik: 'https://api.society.uz/media/news/photo_2024-05-06_12-35-19_2.webp',
  yogoch: 'https://minio.tbcbank.uz/web-tbcbank-uz-strapi-admin-cms/uploads/1-kokand.jpeg',
  'toʻqimachilik': 'https://images.uzum.uz/d2qt9334eu2h0tmq2smg/original.jpg',
  naqqoshlik: 'https://www.advantour.com/img/uzbekistan/bukhara/ustoz-shogird-miniature-workshop3.jpg',
  misgarlik: 'https://api.society.uz/media/news/BQ8A4028.webp',
};

/** An index of the crafts: each one a row with its photograph, where it is made, and what is for sale. */
export default function CategoriesPage() {
  const { t } = useTranslation();
  const [products, setProducts] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    axios.get(`${API_URL}/products`)
      .then((res) => setProducts(Array.isArray(res.data) ? res.data : []))
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const crafts = CATEGORIES.map((cat) => {
    const items = products.filter((p) => toCategoryId(p.category) === cat.id);
    return {
      ...cat,
      count: items.length,
      photo: CRAFT_PHOTOS[cat.id] || items.find((p) => p.image)?.image,
      name: t(`categories_data.${cat.id}.label`, { defaultValue: cat.label }),
      desc: t(`categories_data.${cat.id}.desc`, { defaultValue: '' }),
    };
  });

  return (
    <div className="categories-page page-with-header">
      <PageHead
        title={t('categories_page.title')}
        lead={t('categories_page.subtitle')}
      />

      <div className="container">
        <ul className="craft-index">
          {crafts.map((c) => {
            const empty = loaded && c.count === 0;
            const Row = empty ? 'div' : Link;
            return (
              <li key={c.id} style={{ '--glaze': craftGlaze(c.id) }}>
                <Row className={`craft-row${empty ? ' is-empty' : ''}`} {...(empty ? {} : { to: `/products?category=${c.id}` })}>
                  <span className="craft-photo ravoq">
                    {c.photo ? <img src={c.photo} alt="" loading="lazy" /> : <CategoryIcon name={c.icon} size={36} />}
                  </span>
                  <span className="craft-body">
                    <span className="craft-name">
                      <CategoryIcon name={c.icon} size={18} /> {c.name}
                    </span>
                    {c.desc && <span className="craft-desc">{c.desc}</span>}
                    <span className="craft-meta">
                      {!loaded ? ' ' : empty
                        ? t('home2.coming_soon')
                        : <>{t('categories_page.products_count', { count: c.count })} <ArrowRight size={15} aria-hidden="true" /></>}
                    </span>
                  </span>
                </Row>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
