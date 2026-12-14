import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <main className="page-with-header not-found">
      <div className="container not-found-inner">
        <span className="not-found-arch ravoq" aria-hidden="true">404</span>
        <h1>{t('not_found.title')}</h1>
        <p>{t('not_found.text')}</p>
        <div className="not-found-actions">
          <Link to="/" className="btn btn-primary">{t('not_found.home')}</Link>
          <Link to="/products" className="btn btn-outline">{t('not_found.catalog')}</Link>
        </div>
      </div>
    </main>
  );
}
