import React from 'react';
import { Link } from 'react-router-dom';
import { ThemeCtx } from '../ThemeCtx';
import { LogoLockup, solidBtn } from '../components/shared';

const BG    = '#0A0A0F';
const CARD  = '#111118';
const CARD2 = '#0E0E14';
const BORDER = 'rgba(255,255,255,0.06)';

const PERKS = [
  { title: 'Flexible territory',   desc: 'Work within 20 km of your home city. No relocation required.' },
  { title: 'Performance pay',      desc: '₹800–2,400 per completed field visit. Top agents earn ₹60,000+/mo.' },
  { title: 'Pragma tablet',        desc: 'Pre-loaded with Pragma Agent app. SIM and data plan included.' },
  { title: 'Training included',    desc: '3-day onboarding program. Live support on WhatsApp during first 30 visits.' },
  { title: 'Same-week payout',     desc: 'Earnings transferred every Friday via UPI.' },
  { title: 'Growth path',          desc: 'Top agents get promoted to Area Supervisor roles within 6 months.' },
];

const CITIES = ['Mumbai', 'Delhi NCR', 'Bengaluru', 'Hyderabad', 'Pune', 'Chennai', 'Ahmedabad', 'Surat', 'Jaipur', 'Lucknow', 'Kolkata', 'Indore'];

const FIELD_INIT = { name: '', phone: '', city: '', experience: '', language: '', motivation: '' };

export function CareersPage() {
  const { accent } = React.useContext(ThemeCtx);
  const [form, setForm]       = React.useState(FIELD_INIT);
  const [submitted, setSubmit] = React.useState(false);
  const [loading, setLoading]  = React.useState(false);
  const [error, setError]      = React.useState('');

  function set(k) {
    return e => setForm(f => ({ ...f, [k]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name || !form.phone || !form.city) {
      setError('Please fill in your name, phone, and city.');
      return;
    }
    setLoading(true);
    setError('');
    await new Promise(r => setTimeout(r, 800));
    setLoading(false);
    setSubmit(true);
  }

  const inputStyle = {
    padding: '12px 14px', background: CARD2,
    border: `0.5px solid ${BORDER}`,
    borderRadius: 10, color: '#fff', fontSize: 13,
    fontFamily: 'var(--font-sans)', outline: 'none', width: '100%',
    transition: 'border-color .15s',
  };

  const labelStyle = {
    fontSize: 11, color: '#8A8A99', textTransform: 'uppercase',
    letterSpacing: '0.1em', display: 'block', marginBottom: 6,
  };

  return (
    <div style={{ color: '#fff', minHeight: '100vh' }}>
      <nav style={{ position: 'sticky', top: 0, zIndex: 40, padding: '18px 48px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(10,10,15,0.85)', backdropFilter: 'blur(16px)', borderBottom: `0.5px solid ${BORDER}` }}>
        <Link to="/" style={{ textDecoration: 'none' }}><LogoLockup accent={accent} /></Link>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <Link to="/product" style={{ fontSize: 13, color: '#a0a0af', textDecoration: 'none' }}>Product</Link>
          <Link to="/signin"><button style={solidBtn(accent)}>Get access</button></Link>
        </div>
      </nav>

      {/* Hero */}
      <section style={{ padding: '100px 48px 80px', borderBottom: `0.5px solid ${BORDER}` }}>
        <div style={{ maxWidth: 1240, margin: '0 auto' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: accent, letterSpacing: '0.18em', marginBottom: 16 }}>JOIN PRAGMA</div>
          <h1 style={{ fontSize: 'clamp(36px, 5vw, 64px)', fontWeight: 500, letterSpacing: '-0.025em', lineHeight: 1.05, marginBottom: 20, maxWidth: 820 }}>
            Become a Pragma Field Agent.
          </h1>
          <p style={{ fontSize: 17, color: '#8A8A99', lineHeight: 1.65, maxWidth: 640 }}>
            We're building a network of agents who verify and enrich MSME data on the ground. Flexible hours, competitive pay, meaningful work.
          </p>
        </div>
      </section>

      {/* Perks grid */}
      <section style={{ padding: '80px 48px', borderBottom: `0.5px solid ${BORDER}` }}>
        <div style={{ maxWidth: 1240, margin: '0 auto' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#6a6a7a', letterSpacing: '0.18em', marginBottom: 12 }}>WHAT YOU GET</div>
          <h2 style={{ fontSize: 'clamp(24px, 3vw, 40px)', fontWeight: 500, letterSpacing: '-0.02em', marginBottom: 48 }}>
            Built around your schedule.
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
            {PERKS.map(p => (
              <div key={p.title} style={{ padding: '24px 24px', background: CARD, border: `0.5px solid ${BORDER}`, borderRadius: 14 }}>
                <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 8, color: '#fff' }}>{p.title}</div>
                <div style={{ fontSize: 13, color: '#8A8A99', lineHeight: 1.6 }}>{p.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Cities */}
      <section style={{ padding: '56px 48px', borderBottom: `0.5px solid ${BORDER}`, background: '#07070B' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#6a6a7a', letterSpacing: '0.18em', marginBottom: 16 }}>ACTIVE HIRING</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {CITIES.map(city => (
              <div key={city} style={{ padding: '8px 16px', background: CARD, border: `0.5px solid ${BORDER}`, borderRadius: 999, fontFamily: 'var(--font-mono)', fontSize: 12, color: '#c0c0cc' }}>
                {city}
              </div>
            ))}
            <div style={{ padding: '8px 16px', background: `${accent}18`, border: `0.5px solid ${accent}44`, borderRadius: 999, fontFamily: 'var(--font-mono)', fontSize: 12, color: accent }}>
              + 38 more cities
            </div>
          </div>
        </div>
      </section>

      {/* Application form */}
      <section style={{ padding: '80px 48px' }}>
        <div style={{ maxWidth: 680, margin: '0 auto' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#6a6a7a', letterSpacing: '0.18em', marginBottom: 12 }}>APPLY NOW</div>
          <h2 style={{ fontSize: 'clamp(24px, 3vw, 40px)', fontWeight: 500, letterSpacing: '-0.02em', marginBottom: 8 }}>
            Field Agent Application
          </h2>
          <p style={{ fontSize: 14, color: '#8A8A99', marginBottom: 40, lineHeight: 1.6 }}>
            Takes 3 minutes. Our team reviews applications within 48 hours and reaches out via WhatsApp.
          </p>

          {submitted ? (
            <div style={{ padding: '40px 36px', background: CARD, border: `0.5px solid ${accent}44`, borderRadius: 16, textAlign: 'center' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 28, color: accent, marginBottom: 16 }}>✓</div>
              <div style={{ fontSize: 18, fontWeight: 500, marginBottom: 10 }}>Application received.</div>
              <div style={{ fontSize: 14, color: '#8A8A99', lineHeight: 1.6 }}>
                We'll review your application and reach out on WhatsApp within 48 hours. Keep an eye on your phone.
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div>
                  <label style={labelStyle}>Full name *</label>
                  <input value={form.name} onChange={set('name')} placeholder="Vikram Singh" style={inputStyle}
                    onFocus={e => e.target.style.borderColor = accent + '66'}
                    onBlur={e => e.target.style.borderColor = BORDER}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Phone number *</label>
                  <input value={form.phone} onChange={set('phone')} placeholder="+91 98765 43210" style={inputStyle}
                    onFocus={e => e.target.style.borderColor = accent + '66'}
                    onBlur={e => e.target.style.borderColor = BORDER}
                  />
                </div>
              </div>

              <div>
                <label style={labelStyle}>City *</label>
                <select value={form.city} onChange={set('city')} style={{ ...inputStyle, appearance: 'none' }}>
                  <option value="">Select your city</option>
                  {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label style={labelStyle}>Field experience (optional)</label>
                <select value={form.experience} onChange={set('experience')} style={{ ...inputStyle, appearance: 'none' }}>
                  <option value="">Select experience level</option>
                  <option value="none">No prior field experience</option>
                  <option value="lt1">Less than 1 year</option>
                  <option value="1-3">1–3 years</option>
                  <option value="3+">3+ years</option>
                </select>
              </div>

              <div>
                <label style={labelStyle}>Languages spoken</label>
                <input value={form.language} onChange={set('language')} placeholder="Hindi, English, Marathi..." style={inputStyle}
                  onFocus={e => e.target.style.borderColor = accent + '66'}
                  onBlur={e => e.target.style.borderColor = BORDER}
                />
              </div>

              <div>
                <label style={labelStyle}>Why do you want to join Pragma? (optional)</label>
                <textarea value={form.motivation} onChange={set('motivation')} rows={3}
                  placeholder="Tell us a bit about yourself and what draws you to this role..."
                  style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.6 }}
                  onFocus={e => e.target.style.borderColor = accent + '66'}
                  onBlur={e => e.target.style.borderColor = BORDER}
                />
              </div>

              {error && (
                <div style={{ fontSize: 13, color: '#E24B4A', padding: '10px 14px', background: 'rgba(226,75,74,0.08)', border: '0.5px solid rgba(226,75,74,0.3)', borderRadius: 8 }}>
                  {error}
                </div>
              )}

              <button type="submit" disabled={loading} style={{
                ...solidBtn(accent), padding: '14px', fontSize: 14,
                opacity: loading ? 0.6 : 1, cursor: loading ? 'not-allowed' : 'pointer',
              }}>
                {loading ? 'Submitting…' : 'Submit application →'}
              </button>

              <div style={{ fontSize: 12, color: '#4a4a55', lineHeight: 1.55 }}>
                By applying you agree to Pragma processing your information for recruitment purposes. We don't spam.
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
