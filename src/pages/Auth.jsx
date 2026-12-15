import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../store/useStore';
import { toast } from 'react-toastify';
import { Eye, EyeOff, Mail, Lock, User, Phone, MapPin, CheckCircle2 } from 'lucide-react';
import { FiUser } from 'react-icons/fi';
import { GiPaintedPottery } from 'react-icons/gi';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { API_URL, REGIONS } from '../data/constants';
import './Auth.css';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Only same-site paths are honoured, so a crafted ?redirect= cannot send people off the site.
const safeRedirect = (value) => (value && value.startsWith('/') && !value.startsWith('//') ? value : null);

function Field({ id, label, icon: Icon, error, children }) {
  return (
    <div className={`form-group ${error ? 'has-error' : ''}`}>
      <label className="form-label" htmlFor={id}>{label}</label>
      <div className="input-icon-wrap">
        <Icon size={16} className="input-icon" aria-hidden="true" />
        {children}
      </div>
      {error && <p className="field-error" id={`${id}-error`} role="alert">{error}</p>}
    </div>
  );
}

export default function AuthPage() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { login } = useAuthStore();

  const tab = location.pathname.endsWith('/register') || params.get('tab') === 'register' ? 'register' : 'login';
  const [role, setRole] = useState(params.get('role') === 'craftsman' ? 'craftsman' : 'customer');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState({ name: '', email: '', phone: '', password: '', region: '' });

  const redirect = safeRedirect(params.get('redirect'));

  const switchTab = (next) => {
    setErrors({});
    const keep = new URLSearchParams(params);
    keep.delete('tab');
    const qs = keep.toString();
    navigate(`/auth/${next}${qs ? `?${qs}` : ''}`, { replace: true });
  };

  const inputProps = (id, err) => ({
    id,
    'aria-invalid': err ? 'true' : undefined,
    'aria-describedby': err ? `${id}-error` : undefined,
  });

  const handleLogin = async (e) => {
    e.preventDefault();
    const email = loginForm.email.trim();
    const password = loginForm.password;
    const next = {};
    if (!EMAIL_RE.test(email)) next.email = t('auth.err_email', { defaultValue: "Email manzilini to'g'ri kiriting" });
    if (!password) next.password = t('auth.err_password_required', { defaultValue: 'Parolni kiriting' });
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const { data } = await axios.post(`${API_URL}/auth/login`, { email, password });
      login({ id: data._id, name: data.name, email: data.email, role: data.role }, data.token);
      toast.success(`${t('auth.welcome')}, ${data.name}!`);
      navigate(redirect || (data.role === 'admin' ? '/admin' : data.role === 'craftsman' ? '/dashboard' : '/'));
    } catch (error) {
      const msg = error.response?.data?.message
        || (error.response ? t('auth.login_error') : t('auth.err_network', { defaultValue: "Serverga ulanib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring." }));
      setErrors({ form: msg });
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    const f = { ...registerForm, name: registerForm.name.trim(), email: registerForm.email.trim(), phone: registerForm.phone.trim() };
    const next = {};
    if (f.name.length < 2) next.name = t('auth.err_name', { defaultValue: 'Ismingizni kiriting' });
    if (!EMAIL_RE.test(f.email)) next.email = t('auth.err_email', { defaultValue: "Email manzilini to'g'ri kiriting" });
    if (f.phone && f.phone.replace(/\D/g, '').length < 9) next.phone = t('auth.err_phone', { defaultValue: "Telefon raqami to'liq emas" });
    if (f.password.length < 6) next.password = t('auth.pass_length');
    if (role === 'craftsman' && !f.region) next.region = t('auth.err_region', { defaultValue: 'Viloyatni tanlang' });
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const { data } = await axios.post(`${API_URL}/auth/register`, { ...f, role });
      login({ id: data._id, name: data.name, email: data.email, role: data.role }, data.token);
      toast.success(t('auth.reg_success'));
      navigate(redirect || (role === 'craftsman' ? '/dashboard?tab=settings' : '/'));
    } catch (error) {
      const msg = error.response?.data?.message
        || (error.response ? t('auth.reg_error') : t('auth.err_network', { defaultValue: "Serverga ulanib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring." }));
      setErrors({ form: msg });
    } finally {
      setLoading(false);
    }
  };

  const passToggle = (
    <button
      type="button"
      className="input-toggle"
      onClick={() => setShowPass((v) => !v)}
      aria-label={showPass ? t('auth.hide_password', { defaultValue: 'Parolni yashirish' }) : t('auth.show_password', { defaultValue: "Parolni ko'rsatish" })}
      aria-pressed={showPass}
    >
      {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
    </button>
  );

  return (
    <div className="auth-page page-with-header">
      <div className="auth-layout">
        <aside className="auth-visual" aria-hidden="true">
          <div className="auth-visual-bg">
            <img src="https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=900&q=75" alt="" />
            <div className="auth-visual-overlay" />
          </div>
          <div className="auth-visual-content">
            <h2>{t('auth.title_visual')}</h2>
            <p>{t('auth.desc_visual')}</p>
            <ul className="auth-features">
              {[t('auth.feat1'), t('auth.feat2'), t('auth.feat3'), t('auth.feat4')].map((f) => (
                <li key={f} className="auth-feature-item"><CheckCircle2 size={16} /> <span>{f}</span></li>
              ))}
            </ul>
          </div>
        </aside>

        <div className="auth-form-panel">
          <div className="auth-form-wrap">
            <div className="auth-tabs" role="tablist">
              <button type="button" role="tab" aria-selected={tab === 'login'} className={`auth-tab ${tab === 'login' ? 'active' : ''}`} onClick={() => switchTab('login')}>{t('auth.tab_login')}</button>
              <button type="button" role="tab" aria-selected={tab === 'register'} className={`auth-tab ${tab === 'register' ? 'active' : ''}`} onClick={() => switchTab('register')}>{t('auth.tab_register')}</button>
            </div>

            {tab === 'login' ? (
              <form className="auth-form" onSubmit={handleLogin} noValidate>
                <h1 className="auth-title">{t('auth.login_title')}</h1>
                <p className="auth-subtitle">{t('auth.login_sub')}</p>

                {errors.form && <div className="auth-alert" role="alert">{errors.form}</div>}

                <Field id="login-email" label={t('auth.email')} icon={Mail} error={errors.email}>
                  <input {...inputProps('login-email', errors.email)} className="form-input input-with-icon" type="email" name="email" autoComplete="email" inputMode="email" placeholder="email@example.com"
                    value={loginForm.email} onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })} />
                </Field>
                <Field id="login-password" label={t('auth.password')} icon={Lock} error={errors.password}>
                  <input {...inputProps('login-password', errors.password)} className="form-input input-with-icon input-with-toggle" type={showPass ? 'text' : 'password'} name="password" autoComplete="current-password" placeholder={t('auth.password_placeholder')}
                    value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} />
                  {passToggle}
                </Field>

                <div className="auth-options">
                  <a className="forgot-link" href="mailto:info@hunarmand.uz?subject=Parolni%20tiklash">{t('auth.forgot')}</a>
                </div>

                <button className="btn btn-primary btn-lg auth-submit" type="submit" disabled={loading} aria-busy={loading}>
                  {loading ? <span className="spinner" aria-hidden="true" /> : t('auth.login_btn')}
                </button>

                <p className="auth-switch">
                  {t('auth.no_account')} <button type="button" onClick={() => switchTab('register')}>{t('auth.register_link')}</button>
                </p>
              </form>
            ) : (
              <form className="auth-form" onSubmit={handleRegister} noValidate>
                <h1 className="auth-title">{t('auth.reg_title')}</h1>
                <p className="auth-subtitle">{t('auth.reg_sub')}</p>

                {errors.form && <div className="auth-alert" role="alert">{errors.form}</div>}

                <div className="role-selector" role="radiogroup" aria-label={t('auth.reg_title')}>
                  <button type="button" role="radio" aria-checked={role === 'customer'} className={`role-btn ${role === 'customer' ? 'active' : ''}`} onClick={() => setRole('customer')}>
                    <span className="role-icon"><FiUser size={26} /></span><strong>{t('auth.role_buyer')}</strong><span>{t('auth.role_buyer_desc')}</span>
                  </button>
                  <button type="button" role="radio" aria-checked={role === 'craftsman'} className={`role-btn ${role === 'craftsman' ? 'active' : ''}`} onClick={() => setRole('craftsman')}>
                    <span className="role-icon"><GiPaintedPottery size={26} /></span><strong>{t('auth.role_craftsman')}</strong><span>{t('auth.role_craftsman_desc')}</span>
                  </button>
                </div>

                <Field id="reg-name" label={t('auth.fullname')} icon={User} error={errors.name}>
                  <input {...inputProps('reg-name', errors.name)} className="form-input input-with-icon" name="name" autoComplete="name"
                    value={registerForm.name} onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })} />
                </Field>
                <Field id="reg-email" label={t('auth.email')} icon={Mail} error={errors.email}>
                  <input {...inputProps('reg-email', errors.email)} className="form-input input-with-icon" type="email" name="email" autoComplete="email" inputMode="email" placeholder="email@example.com"
                    value={registerForm.email} onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })} />
                </Field>
                <Field id="reg-phone" label={t('auth.phone')} icon={Phone} error={errors.phone}>
                  <input {...inputProps('reg-phone', errors.phone)} className="form-input input-with-icon" type="tel" name="phone" autoComplete="tel" inputMode="tel" placeholder="+998 90 123 45 67"
                    value={registerForm.phone} onChange={(e) => setRegisterForm({ ...registerForm, phone: e.target.value })} />
                </Field>
                {role === 'craftsman' && (
                  <Field id="reg-region" label={t('auth.region')} icon={MapPin} error={errors.region}>
                    <select {...inputProps('reg-region', errors.region)} className="form-input form-select input-with-icon" name="region" autoComplete="address-level1"
                      value={registerForm.region} onChange={(e) => setRegisterForm({ ...registerForm, region: e.target.value })}>
                      <option value="">{t('auth.select')}</option>
                      {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </Field>
                )}
                <Field id="reg-password" label={t('auth.password')} icon={Lock} error={errors.password}>
                  <input {...inputProps('reg-password', errors.password)} className="form-input input-with-icon input-with-toggle" type={showPass ? 'text' : 'password'} name="new-password" autoComplete="new-password" placeholder={t('auth.reg_pass_placeholder')}
                    value={registerForm.password} onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })} />
                  {passToggle}
                </Field>

                <button className="btn btn-primary btn-lg auth-submit" type="submit" disabled={loading} aria-busy={loading}>
                  {loading ? <span className="spinner" aria-hidden="true" /> : t('auth.reg_btn')}
                </button>

                <p className="auth-terms">{t('auth.terms1')} <Link to="/terms">{t('auth.terms2')}</Link> {t('auth.terms3')} <Link to="/privacy">{t('auth.terms4')}</Link>{t('auth.terms5')}</p>
                <p className="auth-switch">
                  {t('auth.have_account')} <button type="button" onClick={() => switchTab('login')}>{t('auth.login_link')}</button>
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
