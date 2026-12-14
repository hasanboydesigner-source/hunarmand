import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../store/useStore';
import { toast } from 'react-toastify';
import { Eye, EyeOff, Mail, Lock, User, Phone, MapPin, CheckCircle2 } from 'lucide-react';
import { FiUser } from 'react-icons/fi';
import { GiPaintedPottery } from 'react-icons/gi';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { API_URL } from '../data/constants';
import './Auth.css';

export default function AuthPage() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const defaultTab = params.get('tab') === 'register' ? 'register' : 'login';
  const defaultRole = params.get('role') || 'customer';
  const [tab, setTab] = useState(defaultTab);
  const [role, setRole] = useState(defaultRole);
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const { login } = useAuthStore();
  const navigate = useNavigate();

  const [loginForm, setLoginForm]     = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState({ name:'', email:'', phone:'', password:'', region:'' });

  const handleLogin = async (e) => {
    e.preventDefault();
    const trimmedEmail = loginForm.email.trim();
    const trimmedPassword = loginForm.password.trim();
    if (!trimmedEmail || !trimmedPassword) { toast.error(t('auth.fill_fields')); return; }
    setLoading(true);
    
    try {
      // ─── Haqiqiy API orqali kirish ───
      const { data } = await axios.post(`${API_URL}/auth/login`, {
        email: trimmedEmail,
        password: trimmedPassword
      });
      
      const loggedUser = { id: data._id, name: data.name, email: data.email, role: data.role };
      login(loggedUser, data.token);
      toast.success(`${t('auth.welcome')}, ${data.name}!`);
      
      const redirect = params.get('redirect');
      if (redirect) {
        navigate(redirect);
      } else {
        navigate(data.role === 'admin' ? '/admin' : data.role === 'craftsman' ? '/dashboard?tab=settings' : '/');
      }
    } catch (error) {
      console.error("API xatosi:", error);
      toast.error(error.response?.data?.message || t('auth.login_error') || "Tizimga kirishda xatolik yuz berdi");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!registerForm.name || !registerForm.email || !registerForm.password) { toast.error(t('auth.fill_fields')); return; }
    if (registerForm.password.length < 6) { toast.error(t('auth.pass_length')); return; }
    setLoading(true);
    
    try {
      // ─── Haqiqiy API orqali ro'yxatdan o'tish ───
      const { data } = await axios.post(`${API_URL}/auth/register`, {
        name: registerForm.name,
        email: registerForm.email,
        password: registerForm.password,
        phone: registerForm.phone,
        region: registerForm.region,
        role: role
      });

      const loggedUser = { id: data._id, name: data.name, email: data.email, role: data.role };
      login(loggedUser, data.token);

      toast.success(t('auth.reg_success'));
      const redirect = params.get('redirect');
      if (redirect) {
        navigate(redirect);
      } else {
        navigate(role === 'craftsman' ? '/dashboard?tab=settings' : '/');
      }
    } catch (error) {
      console.error("API xatosi:", error);
      toast.error(error.response?.data?.message || t('auth.reg_error') || "Ro'yxatdan o'tishda xatolik yuz berdi");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page page-with-header">
      <div className="auth-layout">
        {/* Left panel */}
        <div className="auth-visual">
          <div className="auth-visual-content">
            <div className="auth-logo">
              <div className="logo-icon"><img src="/new.png" alt="E-Hunarmand" className="logo-img" /></div>
            </div>
            <h2>{t('auth.title_visual')}</h2>
            <p>{t('auth.desc_visual')}</p>
            <div className="auth-features">
              {[
                t('auth.feat1'),
                t('auth.feat2'),
                t('auth.feat3'),
                t('auth.feat4'),
              ].map(f => (
                <div key={f} className="auth-feature-item">
                  <CheckCircle2 size={16} /> <span>{f}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="auth-visual-bg">
            <img src="https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=800&q=80" alt="Crafts" />
            <div className="auth-visual-overlay" />
          </div>
        </div>

        {/* Right: Form */}
        <div className="auth-form-panel">
          <div className="auth-form-wrap">
            <div className="auth-tabs">
              <button className={`auth-tab ${tab==='login'?'active':''}`} onClick={()=>setTab('login')}>{t('auth.tab_login')}</button>
              <button className={`auth-tab ${tab==='register'?'active':''}`} onClick={()=>setTab('register')}>{t('auth.tab_register')}</button>
            </div>

            {tab === 'login' ? (
              <form className="auth-form animate-fadeIn" onSubmit={handleLogin}>
                <h2>{t('auth.login_title')}</h2>
                <p className="auth-subtitle">{t('auth.login_sub')}</p>

                <div className="form-group">
                  <label className="form-label">{t('auth.email')}</label>
                  <div className="input-icon-wrap">
                    <Mail size={16} className="input-icon"/>
                    <input className="form-input input-with-icon" type="email" placeholder="email@example.com"
                      value={loginForm.email} onChange={e=>setLoginForm({...loginForm,email:e.target.value})}/>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">{t('auth.password')}</label>
                  <div className="input-icon-wrap">
                    <Lock size={16} className="input-icon"/>
                    <input className="form-input input-with-icon" type={showPass?'text':'password'} placeholder={t('auth.password_placeholder')}
                      value={loginForm.password} onChange={e=>setLoginForm({...loginForm,password:e.target.value})}/>
                    <button type="button" className="input-toggle" onClick={()=>setShowPass(!showPass)}>
                      {showPass ? <EyeOff size={15}/> : <Eye size={15}/>}
                    </button>
                  </div>
                </div>

                <div className="auth-options">
                  <a className="forgot-link" href="mailto:info@hunarmand.uz?subject=Parolni%20tiklash">{t('auth.forgot')}</a>
                </div>

                <button className="btn btn-primary btn-lg auth-submit" type="submit" disabled={loading}>
                  {loading ? <span className="spinner"/> : t('auth.login_btn')}
                </button>

                <p className="auth-switch">
                  {t('auth.no_account')} <button type="button" onClick={()=>setTab('register')}>{t('auth.register_link')}</button>
                </p>

              </form>
            ) : (
              <form className="auth-form animate-fadeIn" onSubmit={handleRegister}>
                <h2>{t('auth.reg_title')}</h2>
                <p className="auth-subtitle">{t('auth.reg_sub')}</p>

                {/* Role selector */}
                <div className="role-selector">
                  <button type="button" className={`role-btn ${role==='customer'?'active':''}`} onClick={()=>setRole('customer')}>
                    <span className="role-icon"><FiUser size={28} /></span><strong>{t('auth.role_buyer')}</strong><span>{t('auth.role_buyer_desc')}</span>
                  </button>
                  <button type="button" className={`role-btn ${role==='craftsman'?'active':''}`} onClick={()=>setRole('craftsman')}>
                    <span className="role-icon"><GiPaintedPottery size={28} /></span><strong>{t('auth.role_craftsman')}</strong><span>{t('auth.role_craftsman_desc')}</span>
                  </button>
                </div>

                <div className="form-group">
                  <label className="form-label">{t('auth.fullname')}</label>
                  <div className="input-icon-wrap">
                    <User size={16} className="input-icon"/>
                    <input className="form-input input-with-icon" placeholder=""
                      value={registerForm.name} onChange={e=>setRegisterForm({...registerForm,name:e.target.value})}/>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">{t('auth.email')}</label>
                  <div className="input-icon-wrap">
                    <Mail size={16} className="input-icon"/>
                    <input className="form-input input-with-icon" type="email" placeholder="email@example.com"
                      value={registerForm.email} onChange={e=>setRegisterForm({...registerForm,email:e.target.value})}/>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">{t('auth.phone')}</label>
                  <div className="input-icon-wrap">
                    <Phone size={16} className="input-icon"/>
                    <input className="form-input input-with-icon" placeholder="+998 XX XXX XX XX"
                      value={registerForm.phone} onChange={e=>setRegisterForm({...registerForm,phone:e.target.value})}/>
                  </div>
                </div>
                {role==='craftsman' && (
                  <div className="form-group">
                    <label className="form-label">{t('auth.region')}</label>
                    <div className="input-icon-wrap">
                      <MapPin size={16} className="input-icon"/>
                      <select className="form-input form-select input-with-icon"
                        value={registerForm.region} onChange={e=>setRegisterForm({...registerForm,region:e.target.value})}>
                        <option value="">{t('auth.select')}</option>
                        {['Toshkent','Samarqand','Buxoro','Namangan','Andijon'].map(r=><option key={r}>{r}</option>)}
                      </select>
                    </div>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">{t('auth.password')}</label>
                  <div className="input-icon-wrap">
                    <Lock size={16} className="input-icon"/>
                    <input className="form-input input-with-icon" type={showPass?'text':'password'} placeholder={t('auth.reg_pass_placeholder')}
                      value={registerForm.password} onChange={e=>setRegisterForm({...registerForm,password:e.target.value})}/>
                    <button type="button" className="input-toggle" onClick={()=>setShowPass(!showPass)}>
                      {showPass ? <EyeOff size={15}/> : <Eye size={15}/>}
                    </button>
                  </div>
                </div>

                <button className="btn btn-primary btn-lg auth-submit" type="submit" disabled={loading}>
                  {loading ? <span className="spinner"/> : t('auth.reg_btn')}
                </button>

                <p className="auth-terms">{t('auth.terms1')} <Link to="/terms">{t('auth.terms2')}</Link> {t('auth.terms3')} <Link to="/privacy">{t('auth.terms4')}</Link>{t('auth.terms5')}</p>
                <p className="auth-switch">
                  {t('auth.have_account')} <button type="button" onClick={()=>setTab('login')}>{t('auth.login_link')}</button>
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
      
    </div>
  );
}
