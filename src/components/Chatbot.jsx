import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { MessageSquare, X, Send, Bot, Gift, Sparkles, Gem, Truck, RotateCcw } from 'lucide-react';
import { useLocation, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { API_URL } from '../data/constants';
import { useAuthStore } from '../store/useStore';
import { gsap, prefersReducedMotion } from '../motion/gsap';
import './Chatbot.css';

const QUICK_REPLIES = [
  { icon: Gift, glaze: 'anor', text: { uz: "Sovg'a qidiryapman", ru: 'Ищу подарок', en: 'Looking for a gift' } },
  { icon: Sparkles, glaze: 'lojuvard', text: { uz: 'Keramika mahsulotlari', ru: 'Керамические изделия', en: 'Ceramic products' } },
  { icon: Gem, glaze: 'zar', text: { uz: 'Zargarlik buyumlari', ru: 'Ювелирные изделия', en: 'Jewelry' } },
  { icon: Truck, glaze: 'firuza', text: { uz: 'Yetkazib berish qanday?', ru: 'Как работает доставка?', en: 'How does delivery work?' } },
];

const COPY = {
  uz: {
    greet: "Assalomu alaykum! Men E-Hunarmand yordamchisiman. Sovg'a tanlash, mahsulot topish yoki yetkazib berish haqida so'rang.",
    greetUser: (n) => `Assalomu alaykum, **${n}**! Bugun nima qidiryapsiz? Sovg'a tanlashda yoki mahsulot topishda yordam beraman.`,
    title: 'E-Hunarmand yordamchisi', subtitle: "Mahsulot tanlashda yordam beradi",
    placeholder: 'Savolingizni yozing…', send: 'Yuborish', open: 'Yordamchini ochish', close: 'Yopish',
    reset: 'Yangi suhbat', error: "Javob olib bo'lmadi. Internetni tekshirib, qayta yuboring.", retry: 'Qayta yuborish',
    thinking: 'Yordamchi javob yozmoqda',
  },
  ru: {
    greet: 'Здравствуйте! Я помощник E-Hunarmand. Спросите о подарке, товаре или доставке.',
    greetUser: (n) => `Здравствуйте, **${n}**! Что ищете сегодня? Помогу выбрать подарок или найти товар.`,
    title: 'Помощник E-Hunarmand', subtitle: 'Поможет выбрать товар',
    placeholder: 'Напишите вопрос…', send: 'Отправить', open: 'Открыть помощника', close: 'Закрыть',
    reset: 'Новый диалог', error: 'Не удалось получить ответ. Проверьте интернет и отправьте снова.', retry: 'Отправить снова',
    thinking: 'Помощник печатает',
  },
  en: {
    greet: 'Hello! I am the E-Hunarmand assistant. Ask me about gifts, products or delivery.',
    greetUser: (n) => `Hello, **${n}**! What are you looking for today? I can help you pick a gift or find a product.`,
    title: 'E-Hunarmand assistant', subtitle: 'Helps you choose',
    placeholder: 'Type your question…', send: 'Send', open: 'Open assistant', close: 'Close',
    reset: 'New chat', error: "Couldn't get a reply. Check your connection and send again.", retry: 'Send again',
    thinking: 'Assistant is typing',
  },
};

const STORE_KEY = 'chatbot-history';

const safeHref = (href) => (/^(\/|https?:\/\/)/.test(href) ? href : null);

// Inline markdown used by the assistant: **bold**, [text](url), ![alt](img), line breaks.
function renderInline(text, onNavigate) {
  const parts = text.split(/(!\[[^\]]*\]\([^)\s]+\)|\[[^\]]+\]\([^)\s]+\)|\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (!part) return null;
    const img = part.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (img) {
      const src = safeHref(img[2]);
      return src ? (
        <figure key={i} className="cb-figure">
          <img src={src} alt={img[1]} loading="lazy" />
          {img[1] && <figcaption>{img[1]}</figcaption>}
        </figure>
      ) : null;
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (link) {
      const href = safeHref(link[2]);
      if (!href) return <span key={i}>{link[1]}</span>;
      return href.startsWith('/')
        ? <Link key={i} to={href} className="cb-link" onClick={onNavigate}>{link[1]}</Link>
        : <a key={i} href={href} className="cb-link" target="_blank" rel="noopener noreferrer">{link[1]}</a>;
    }
    const bold = part.match(/^\*\*([^*]+)\*\*$/);
    if (bold) return <strong key={i}>{bold[1]}</strong>;
    return <span key={i}>{part}</span>;
  });
}

function renderMarkdown(text, onNavigate) {
  return text.split('\n').map((line, i, all) => {
    const bullet = line.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/);
    const body = renderInline(bullet ? bullet[1] : line, onNavigate);
    return (
      <span key={i} className={bullet ? 'cb-line cb-line--bullet' : 'cb-line'}>
        {body}
        {i < all.length - 1 && !bullet && <br />}
      </span>
    );
  });
}

const readHistory = () => {
  try {
    const v = JSON.parse(sessionStorage.getItem(STORE_KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch { return []; }
};

export default function Chatbot() {
  const { user } = useAuthStore();
  const { i18n } = useTranslation();
  const lang = COPY[i18n.language] ? i18n.language : 'uz';
  const copy = COPY[lang];
  const location = useLocation();

  const [isOpen, setIsOpen] = useState(false);
  const [history, setHistory] = useState(readHistory); // only real exchanges, no greeting
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const launcherRef = useRef(null);

  const firstName = user?.name ? user.name.split(' ')[0] : '';
  const greeting = firstName ? copy.greetUser(firstName) : copy.greet;
  const messages = [{ role: 'ai', text: greeting }, ...history];

  useEffect(() => { sessionStorage.setItem(STORE_KEY, JSON.stringify(history.slice(-30))); }, [history]);

  // After the onboarding tour: on wide screens the assistant opens once; on phones it
  // would cover the page, so only the launcher nods to show where help is.
  useEffect(() => {
    let timer;
    const onDone = () => {
      timer = setTimeout(() => {
        if (window.matchMedia('(min-width: 769px)').matches) { setIsOpen(true); return; }
        const btn = launcherRef.current;
        if (!btn || prefersReducedMotion()) return;
        gsap.timeline()
          .fromTo(btn, { scale: 1 }, { scale: 1.18, duration: 0.18, ease: 'power2.out' })
          .to(btn, { rotate: -12, duration: 0.08, yoyo: true, repeat: 3, ease: 'sine.inOut' })
          .to(btn, { scale: 1, rotate: 0, duration: 0.45, ease: 'elastic.out(1.1, 0.45)', clearProps: 'transform' });
      }, 800);
    };
    window.addEventListener('onboarding-tour-finished', onDone);
    return () => { window.removeEventListener('onboarding-tour-finished', onDone); clearTimeout(timer); };
  }, []);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [history, isOpen, isLoading, failed]);

  useEffect(() => {
    if (!isOpen) return undefined;
    inputRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen]);

  // Hidden where it would cover forms (sign-in, checkout) and inside the back-office.
  if (/^\/(dashboard|admin|auth|checkout)/.test(location.pathname)) return null;

  function close() {
    setIsOpen(false);
    setTimeout(() => launcherRef.current?.focus(), 0);
  }

  const ask = async (thread) => {
    setIsLoading(true);
    setFailed(false);
    try {
      const { data } = await axios.post(`${API_URL}/chatbot`, {
        messages: [{ role: 'ai', text: greeting }, ...thread].map((m) => ({ role: m.role, text: m.text })),
        language: lang,
      }, { silent: true });
      setHistory([...thread, { role: 'ai', text: data.text }]);
    } catch {
      setFailed(true);
    } finally {
      setIsLoading(false);
    }
  };

  const send = (text) => {
    const value = (text ?? input).trim();
    if (!value || isLoading) return;
    const thread = [...history, { role: 'user', text: value }];
    setHistory(thread);
    setInput('');
    ask(thread);
  };

  const reset = () => { setHistory([]); setFailed(false); setInput(''); inputRef.current?.focus(); };

  return (
    <>
      {!isOpen && (
        <button ref={launcherRef} id="tour-chatbot-btn" type="button" className="cb-launcher" onClick={() => setIsOpen(true)} aria-label={copy.open}>
          <MessageSquare size={22} />
        </button>
      )}

      {isOpen && <div className="cb-scrim" onClick={close} aria-hidden="true" />}
      {isOpen && (
        <section className="cb-window" role="dialog" aria-label={copy.title}>
          <header className="cb-head">
            <span className="cb-head-icon" aria-hidden="true"><Bot size={18} /></span>
            <div className="cb-head-text">
              <h2>{copy.title}</h2>
              <p>{copy.subtitle}</p>
            </div>
            {history.length > 0 && (
              <button type="button" className="cb-icon-btn" onClick={reset} aria-label={copy.reset} title={copy.reset}>
                <RotateCcw size={16} />
              </button>
            )}
            <button type="button" className="cb-icon-btn" onClick={close} aria-label={copy.close}>
              <X size={18} />
            </button>
          </header>

          <div className="cb-messages" ref={listRef} aria-live="polite">
            {messages.map((m, i) => (
              <div key={i} className={`cb-msg cb-msg--${m.role === 'user' ? 'user' : 'ai'}`}>
                <div className="cb-bubble">
                  {m.role === 'user' ? m.text : renderMarkdown(m.text, () => setIsOpen(false))}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="cb-msg cb-msg--ai">
                <div className="cb-bubble cb-typing" role="status" aria-label={copy.thinking}><span /><span /><span /></div>
              </div>
            )}

            {failed && !isLoading && (
              <div className="cb-error" role="alert">
                <p>{copy.error}</p>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => ask(history)}>
                  <RotateCcw size={14} /> {copy.retry}
                </button>
              </div>
            )}
          </div>

          {history.length === 0 && !isLoading && (
            <div className="cb-quick">
              {QUICK_REPLIES.map(({ icon: Icon, glaze, text }) => (
                <button key={text.uz} type="button" className="cb-chip" style={{ '--glaze': `var(--${glaze})` }} onClick={() => send(text[lang] || text.uz)}>
                  <Icon size={13} aria-hidden="true" /> {text[lang] || text.uz}
                </button>
              ))}
            </div>
          )}

          <form className="cb-form" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <input
              ref={inputRef}
              className="cb-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={copy.placeholder}
              aria-label={copy.placeholder}
              maxLength={1500}
              enterKeyHint="send"
            />
            <button type="submit" className="cb-send" disabled={isLoading || !input.trim()} aria-label={copy.send}>
              <Send size={16} />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
