import { useState } from 'react';
import { Star, ThumbsUp, MessageSquare, CheckCircle2, CornerDownRight } from 'lucide-react';


function Stars({ rating }) {
  return (
    <div style={{ display: 'flex', gap: 2 }}>
      {[1,2,3,4,5].map(i => (
        <Star key={i} size={14} fill={i <= rating ? 'var(--zar)' : 'transparent'} color={i <= rating ? 'var(--zar)' : '#d1d5db'}/>
      ))}
    </div>
  );
}

export default function DashboardReviews({ reviews = [], handleReplyReview }) {
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const avg = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : "0.0";

  const onSubmitReply = async (r) => {
    if (!replyText.trim() || !handleReplyReview) return;
    setIsSubmitting(true);
    const success = await handleReplyReview(r._id || r.id, r.productId, replyText);
    if (success) {
      setReplyingTo(null);
      setReplyText('');
    }
    setIsSubmitting(false);
  };

  return (
    <div className="animate-fadeIn">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: '#111', margin: 0, letterSpacing: '-0.4px' }}>Sharhlar</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#666' }}>
          <Star size={15} fill="var(--zar)" color="var(--zar)"/>
          <strong style={{ color: '#111' }}>{avg}</strong>
          <span>o'rtacha reyting · {reviews.length} ta sharh</span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {reviews.length > 0 ? (
          reviews.map((r, idx) => (
            <div key={r._id || r.id || `review-${idx}`} style={{
              background: 'var(--bg-primary)', border: '1px solid var(--border-light)',
              borderRadius: 14, padding: '18px 20px',
            }}>
              {/* Top row */}
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {/* Avatar */}
                  <div style={{
                    width: 36, height: 36, borderRadius: 10,
                    background: 'var(--bg-tertiary)', color: '#333',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 700, fontSize: 14, flexShrink: 0
                  }}>
                    {r.author ? r.author[0].toUpperCase() : 'M'}
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontWeight: 600, fontSize: 14, color: '#111' }}>{r.author || 'Mijoz'} ({r.productName})</span>
                      {r.verified && (
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', gap: 3,
                          background: '#dcfce7', color: '#15803d',
                          fontSize: 11, fontWeight: 600,
                          padding: '2px 8px', borderRadius: 99
                        }}>
                          <CheckCircle2 size={10}/> Tasdiqlangan
                        </span>
                      )}
                    </div>
                    <div style={{ marginTop: 3 }}>
                      <Stars rating={r.rating}/>
                    </div>
                  </div>
                </div>
                <span style={{ fontSize: 12, color: '#aaa' }}>{new Date(r.createdAt || Date.now()).toLocaleDateString('uz-UZ')}</span>
              </div>

              {/* Review text */}
              <p style={{ fontSize: 13.5, color: '#444', lineHeight: 1.65, margin: 0 }}>{r.text}</p>

              {/* Reply Display */}
              {r.reply && (
                <div style={{ 
                  marginTop: 12, padding: '10px 14px', 
                  background: 'var(--brand-50)', borderRadius: 8, 
                  borderLeft: '3px solid var(--brand-500)',
                  display: 'flex', gap: 8
                }}>
                  <CornerDownRight size={16} color="var(--brand-500)" style={{ flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <strong style={{ fontSize: 13, color: 'var(--brand-500)', display: 'block', marginBottom: 2 }}>Sizning javobingiz:</strong>
                    <p style={{ fontSize: 13, color: '#555', margin: 0, lineHeight: 1.5 }}>{r.reply}</p>
                  </div>
                </div>
              )}

              {/* Footer */}
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--bg-tertiary)'
              }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#888' }}>
                  <ThumbsUp size={13} color="var(--brand-500)"/> {r.helpful || 0} ta foydali
                </span>
                
                {!r.reply && (
                  <button 
                    onClick={() => { setReplyingTo(replyingTo === (r._id || r.id) ? null : (r._id || r.id)); setReplyText(''); }}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                      padding: '6px 14px', borderRadius: 8,
                      border: '1.5px solid var(--border-light)', background: replyingTo === (r._id || r.id) ? '#f9f9f9' : '#fff',
                      fontSize: 12.5, fontWeight: 500, color: '#555',
                      cursor: 'pointer', transition: 'all 0.15s'
                    }}
                  >
                    <MessageSquare size={13}/> {replyingTo === (r._id || r.id) ? 'Bekor qilish' : 'Javob berish'}
                  </button>
                )}
              </div>

              {/* Reply Input Box */}
              {replyingTo === (r._id || r.id) && !r.reply && (
                <div style={{ marginTop: 12, display: 'flex', gap: 8, alignItems: 'flex-start' }} className="animate-fadeIn">
                  <textarea 
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Mijozga javob yozing..."
                    style={{
                      flex: 1, padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-light)',
                      fontSize: 13.5, resize: 'vertical', minHeight: 60, outline: 'none', fontFamily: 'inherit'
                    }}
                  />
                  <button 
                    onClick={() => onSubmitReply(r)}
                    disabled={isSubmitting || !replyText.trim()}
                    style={{
                      padding: '8px 16px', background: 'var(--brand-500)', color: '#fff',
                      border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600,
                      cursor: isSubmitting || !replyText.trim() ? 'not-allowed' : 'pointer',
                      opacity: isSubmitting || !replyText.trim() ? 0.7 : 1,
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {isSubmitting ? 'Yuborilmoqda...' : 'Yuborish'}
                  </button>
                </div>
              )}
            </div>
          ))
        ) : (
          <div style={{ textAlign: 'center', padding: '40px 0', color: '#888' }}>
            Hozircha sharhlar yo'q
          </div>
        )}
      </div>
    </div>
  );
}
