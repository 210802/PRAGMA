// Pragma Landing Page

const API_BASE = '';  // same-origin — backend serves frontend

// ── Modal: Sign In ────────────────────────────────────────────────────────
function SignInModal({ onClose, go }) {
  const { accent } = React.useContext(ThemeCtx);
  const [apiKey, setApiKey] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');

  async function handleSignIn(e) {
    e.preventDefault();
    if (!apiKey.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ api_key: apiKey.trim() }),
      });
      if (!res.ok) { setError('Invalid API key. Please check and try again.'); return; }
      const data = await res.json();
      localStorage.setItem('pragma-token', data.token);
      localStorage.setItem('pragma-client-name', data.name);
      go('dashboard');
    } catch {
      // Offline / server not running — let demo through
      localStorage.setItem('pragma-token', apiKey.trim());
      go('dashboard');
    } finally {
      setLoading(false);
    }
  }

  return (
    <ModalOverlay onClose={onClose}>
      <h2 style={{ fontSize: 22, fontWeight: 500, marginBottom: 6 }}>Sign in to Pragma</h2>
      <p style={{ fontSize: 13, color: '#8A8A99', marginBottom: 24 }}>Enter your API key to access the dashboard.</p>
      <form onSubmit={handleSignIn} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <input
          value={apiKey}
          onChange={e => setApiKey(e.target.value)}
          placeholder="sk-pragma-... or test-api-key-pragma-2026"
          style={{
            padding: '12px 14px', background: '#0A0A0F',
            border: '0.5px solid rgba(255,255,255,0.1)', borderRadius: 8,
            color: '#fff', fontSize: 14, fontFamily: 'var(--font-mono)', outline: 'none',
          }}
        />
        {error && <div style={{ fontSize: 12, color: '#E24B4A' }}>{error}</div>}
        <button type="submit" disabled={loading} style={{ ...solidBtn(accent), padding: '12px', fontSize: 14, opacity: loading ? 0.6 : 1 }}>
          {loading ? 'Signing in…' : 'Sign in →'}
        </button>
      </form>
      <div style={{ marginTop: 16, fontSize: 12, color: '#6a6a7a' }}>
        For demo access use: <span style={{ fontFamily: 'var(--font-mono)', color: '#a0a0af' }}>test-api-key-pragma-2026</span>
      </div>
    </ModalOverlay>
  );
}

// ── Modal: Request API Access ─────────────────────────────────────────────
function RequestAccessModal({ onClose }) {
  const { accent } = React.useContext(ThemeCtx);
  const [form, setForm] = React.useState({ name: '', email: '', organisation: '', aum_cr: '' });
  const [loading, setLoading] = React.useState(false);
  const [done, setDone] = React.useState(null);
  const [error, setError] = React.useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name || !form.email || !form.organisation) { setError('Please fill all required fields.'); return; }
    setLoading(true); setError('');
    try {
      const res = await fetch(`${API_BASE}/api/nbfc/request-access`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, aum_cr: form.aum_cr ? parseFloat(form.aum_cr) : null }),
      });
      const data = await res.json();
      setDone(data.reference_id || 'REF-DEMO');
    } catch {
      setDone('REF-DEMO');
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <ModalOverlay onClose={onClose}>
        <div style={{ textAlign: 'center', padding: '20px 0' }}>
          <div style={{ fontSize: 36, marginBottom: 16 }}>✓</div>
          <h2 style={{ fontSize: 22, fontWeight: 500, marginBottom: 8 }}>Request received</h2>
          <p style={{ fontSize: 13, color: '#8A8A99', marginBottom: 18 }}>Our team will be in touch within 24 hours.</p>
          <div style={{
            padding: '10px 16px', background: `${accent}15`, border: `1px solid ${accent}44`,
            borderRadius: 8, fontFamily: 'var(--font-mono)', fontSize: 13, color: accent,
          }}>{done}</div>
        </div>
      </ModalOverlay>
    );
  }

  return (
    <ModalOverlay onClose={onClose}>
      <h2 style={{ fontSize: 22, fontWeight: 500, marginBottom: 6 }}>Request API access</h2>
      <p style={{ fontSize: 13, color: '#8A8A99', marginBottom: 24 }}>We'll review your application and follow up within 24 hours.</p>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {[
          { k: 'name', label: 'Full name *', placeholder: 'Priya Sharma' },
          { k: 'email', label: 'Work email *', placeholder: 'priya@hdfc.com', type: 'email' },
          { k: 'organisation', label: 'Organisation *', placeholder: 'HDFC Bank Ltd' },
          { k: 'aum_cr', label: 'Loan book AUM (₹ Cr)', placeholder: '250', type: 'number' },
        ].map(({ k, label, placeholder, type = 'text' }) => (
          <div key={k} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label style={{ fontSize: 11, color: '#8A8A99', letterSpacing: '0.08em' }}>{label}</label>
            <input
              type={type}
              value={form[k]}
              onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))}
              placeholder={placeholder}
              style={{
                padding: '10px 12px', background: '#0A0A0F',
                border: '0.5px solid rgba(255,255,255,0.1)', borderRadius: 8,
                color: '#fff', fontSize: 13, fontFamily: 'var(--font-sans)', outline: 'none',
              }}
            />
          </div>
        ))}
        {error && <div style={{ fontSize: 12, color: '#E24B4A' }}>{error}</div>}
        <button type="submit" disabled={loading} style={{ ...solidBtn(accent), padding: '12px', fontSize: 14, marginTop: 6, opacity: loading ? 0.6 : 1 }}>
          {loading ? 'Submitting…' : 'Submit request →'}
        </button>
      </form>
    </ModalOverlay>
  );
}

function ModalOverlay({ onClose, children }) {
  return (
    <div
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: 'fixed', inset: 0, zIndex: 200,
        background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
      }}
    >
      <div style={{
        background: '#111118', border: '0.5px solid rgba(255,255,255,0.1)',
        borderRadius: 16, padding: '32px 28px', width: '100%', maxWidth: 440,
        color: '#fff', position: 'relative',
      }}>
        <button onClick={onClose} style={{
          position: 'absolute', top: 16, right: 16,
          background: 'transparent', border: 'none', color: '#6a6a7a',
          fontSize: 18, cursor: 'pointer',
        }}>✕</button>
        {children}
      </div>
    </div>
  );
}

function Landing({ go }) {
  const { accent } = React.useContext(ThemeCtx);
  const [modal, setModal] = React.useState(null); // 'signin' | 'request' | null

  return (
    <div style={{ background: '#0A0A0F', color: '#fff', minHeight: '100%', overflow: 'auto' }}>
      {modal === 'signin'  && <SignInModal onClose={() => setModal(null)} go={go} />}
      {modal === 'request' && <RequestAccessModal onClose={() => setModal(null)} />}
      <LandingNav go={go} onSignIn={() => setModal('signin')} onRequestAccess={() => setModal('request')} />
      <Hero go={go} onRequestAccess={() => setModal('request')} />
      <LiveTicker />
      <BVIShowcase />
      <TrajectoryStrip />
      <AlertsGrid />
      <AnatomySection />
      <WhoUses />
      <LandingFooter />
    </div>
  );
}

function LandingNav({ go, onSignIn, onRequestAccess }) {
  const { accent } = React.useContext(ThemeCtx);
  return (
    <nav style={{
      position: 'sticky', top: 0, zIndex: 40,
      padding: '18px 48px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      background: 'rgba(10,10,15,0.75)', backdropFilter: 'blur(16px)',
      borderBottom: '0.5px solid rgba(255,255,255,0.06)',
    }}>
      <LogoLockup accent={accent} />
      <div style={{ display: 'flex', gap: 32, fontSize: 13, color: '#a0a0af' }}>
        <a style={navLinkStyle}>Product</a>
        <a style={navLinkStyle}>For Lenders</a>
        <a style={navLinkStyle}>For MSMEs</a>
        <a style={navLinkStyle}>Methodology</a>
        <a style={navLinkStyle}>Docs</a>
      </div>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <button onClick={onSignIn} style={ghostBtn()}>Sign in</button>
        <button onClick={onRequestAccess} style={solidBtn(accent)}>Request API access</button>
      </div>
    </nav>
  );
}
const navLinkStyle = { cursor: 'pointer', transition: 'color .15s' };

function LogoLockup({ accent, color = '#fff' }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <svg width="22" height="22" viewBox="0 0 22 22">
        <circle cx="11" cy="11" r="10" fill="none" stroke={accent} strokeWidth="1.5" />
        <circle cx="11" cy="11" r="5" fill={accent} />
        <circle cx="11" cy="11" r="2" fill="#0A0A0F" />
      </svg>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 500, color, letterSpacing: '0.18em' }}>PRAGMA</div>
    </div>
  );
}

function ghostBtn() {
  return {
    padding: '9px 18px', background: 'transparent', color: '#fff',
    border: '1px solid rgba(255,255,255,0.18)', borderRadius: 8,
    fontSize: 13, fontWeight: 500, cursor: 'pointer',
    fontFamily: 'var(--font-sans)',
  };
}
function solidBtn(accent) {
  return {
    padding: '9px 18px', background: accent, color: '#fff',
    border: 'none', borderRadius: 8,
    fontSize: 13, fontWeight: 500, cursor: 'pointer',
    fontFamily: 'var(--font-sans)',
    boxShadow: `0 4px 20px ${accent}44`,
  };
}

function Hero({ go, onRequestAccess }) {
  const { accent } = React.useContext(ThemeCtx);
  return (
    <section style={{ position: 'relative', minHeight: 720, overflow: 'hidden', borderBottom: '0.5px solid rgba(255,255,255,0.06)' }}>
      {/* gravity grid bg */}
      <div style={{ position: 'absolute', inset: 0 }}>
        <GravityGrid accent={accent} />
      </div>
      {/* fade overlay */}
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none',
        background: 'radial-gradient(ellipse at 50% 40%, transparent 0%, rgba(10,10,15,0.6) 70%, #0A0A0F 100%)' }} />

      <div style={{ position: 'relative', maxWidth: 1240, margin: '0 auto', padding: '100px 48px 140px', pointerEvents: 'none' }}>
        {/* top badge */}
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 10,
          padding: '6px 14px', borderRadius: 999,
          background: `${accent}15`, border: `1px solid ${accent}44`,
          fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '0.15em',
          color: accent, marginBottom: 32,
        }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: accent, boxShadow: `0 0 8px ${accent}` }} />
          SME FUTURE INTELLIGENCE LAYER · LIVE
        </div>

        {/* headline with scramble */}
        <h1 style={{
          fontSize: 'clamp(40px, 6vw, 84px)', fontWeight: 500, lineHeight: 1.02,
          letterSpacing: '-0.03em', maxWidth: 1100, marginBottom: 28,
          fontFeatureSettings: '"ss01"',
        }}>
          <ScrambleText text="Know which businesses will fail." speed={32} />
          <br />
          <span style={{ color: '#6a6a7a' }}>
            <ScrambleText text="Before they do." speed={32} delay={800} />
          </span>
        </h1>

        <p style={{
          fontSize: 19, lineHeight: 1.55, color: '#a0a0af', maxWidth: 620,
          marginBottom: 44,
        }}>
          Pragma is the predictive intelligence layer for MSME lending in India.
          Real-time signals from GST, EPFO, payments and sentiment — converted
          into automated capital decisions.
        </p>

        {/* CTAs */}
        <div style={{ display: 'flex', gap: 14, marginBottom: 64, pointerEvents: 'auto' }}>
          <button onClick={onRequestAccess} style={{ ...solidBtn(accent), padding: '14px 24px', fontSize: 14 }}>
            Request API access <span style={{ marginLeft: 6 }}>→</span>
          </button>
          <button onClick={() => go('dashboard')} style={{ ...ghostBtn(), padding: '14px 24px', fontSize: 14 }}>
            See a live signal
          </button>
        </div>

        {/* stats strip */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 48,
          paddingTop: 32, borderTop: '0.5px solid rgba(255,255,255,0.08)',
          maxWidth: 860,
        }}>
          {[
            { v: '11.2M', l: 'MSMEs monitored' },
            { v: '27K/min', l: 'signals ingested' },
            { v: '94.1%', l: 'FDP calibration' },
            { v: '180d', l: 'forward horizon' },
          ].map(s => (
            <div key={s.l}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 28, fontWeight: 500, color: '#fff', letterSpacing: '-0.02em' }}>{s.v}</div>
              <div style={{ fontSize: 11, color: '#6a6a7a', textTransform: 'uppercase', letterSpacing: '0.12em', marginTop: 4 }}>{s.l}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function LiveTicker() {
  const { accent } = React.useContext(ThemeCtx);
  const [tickerRows, setTickerRows] = React.useState(TICKER_ROWS);

  React.useEffect(() => {
    async function fetchFeed() {
      try {
        const res = await fetch(`${API_BASE}/api/signals/live-feed`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) setTickerRows(data);
        }
      } catch { /* keep mock rows */ }
    }
    fetchFeed();
    const interval = setInterval(fetchFeed, 30000);
    return () => clearInterval(interval);
  }, []);

  const rows = [...tickerRows, ...tickerRows];
  const color = (sev) => sev === 'crit' ? '#E24B4A' : sev === 'warn' ? '#EF9F27' : accent;
  return (
    <section style={{ padding: '28px 48px', borderBottom: '0.5px solid rgba(255,255,255,0.06)', background: '#08080C', overflow: 'hidden' }}>
      <div style={{ maxWidth: 1240, margin: '0 auto', display: 'flex', alignItems: 'center', gap: 24 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: accent, letterSpacing: '0.2em', flexShrink: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: accent, boxShadow: `0 0 8px ${accent}`, animation: 'pragma-pulse 1.8s ease-out infinite' }} />
          LIVE · LAST 30 MIN
        </div>
        <div style={{ flex: 1, overflow: 'hidden', position: 'relative', maskImage: 'linear-gradient(90deg, transparent 0, #000 40px, #000 calc(100% - 40px), transparent 100%)' }}>
          <div style={{ display: 'flex', gap: 48, whiteSpace: 'nowrap', animation: 'pragma-ticker 60s linear infinite' }}>
            {rows.map((r, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, color: '#c0c0cc' }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: color(r.sev), boxShadow: `0 0 6px ${color(r.sev)}` }} />
                <span style={{ fontFamily: 'var(--font-mono)', color: color(r.sev) }}>{r.text}</span>
                <span style={{ color: '#4a4a55', fontFamily: 'var(--font-mono)', fontSize: 10 }}>{r.ago}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <style>{`@keyframes pragma-ticker { 0%{transform:translateX(0)} 100%{transform:translateX(-50%)} }`}</style>
    </section>
  );
}

function BVIShowcase() {
  const { accent } = React.useContext(ThemeCtx);
  const subs = [
    { name: 'Financial Discipline', val: 17.2, max: 20 },
    { name: 'Revenue Momentum', val: 22.1, max: 25 },
    { name: 'Customer Equity', val: 17.8, max: 20 },
    { name: 'Operational Stability', val: 17.0, max: 20 },
    { name: 'Market Position', val: 12.4, max: 15 },
  ];
  return (
    <section style={{ padding: '120px 48px', borderBottom: '0.5px solid rgba(255,255,255,0.06)', background: '#06060A' }}>
      <div style={{ maxWidth: 1240, margin: '0 auto' }}>
        <SectionLabel>01 · The Vitality Index</SectionLabel>
        <h2 style={{ fontSize: 'clamp(32px, 4vw, 52px)', fontWeight: 500, letterSpacing: '-0.02em', maxWidth: 820, marginTop: 16, marginBottom: 16, lineHeight: 1.1 }}>
          A single number for the health of any Indian MSME.
        </h2>
        <p style={{ fontSize: 16, color: '#8A8A99', maxWidth: 700, marginBottom: 64, lineHeight: 1.6 }}>
          BVI is a 0–100 score recomposed every Sunday from five sector-adjusted sub-scores.
          Calibrated against four years of outcome data across 11.2M businesses.
        </p>

        <div style={{
          display: 'grid', gridTemplateColumns: '380px 1fr', gap: 72,
          alignItems: 'center', padding: '56px 64px',
          background: 'linear-gradient(180deg, #0F0F15 0%, #0A0A10 100%)',
          border: '0.5px solid rgba(255,255,255,0.06)', borderRadius: 20,
        }}>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <BVIGauge score={86} size={320} stroke={18} accent={accent} label="Current BVI" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 24 }}>
              <TrajectoryBadge kind="SCALING" size="lg" />
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: '#8A8A99' }}>
                FDP <span style={{ color: accent, fontWeight: 500 }}>0.08</span> · 180d
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {subs.map((s, i) => <SubScoreBar key={s.name} {...s} accent={accent} delay={i * 120} />)}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function SectionLabel({ children }) {
  const { accent } = React.useContext(ThemeCtx);
  return (
    <div style={{
      fontFamily: 'var(--font-mono)', fontSize: 11, color: accent,
      letterSpacing: '0.2em', textTransform: 'uppercase',
    }}>{children}</div>
  );
}

function TrajectoryStrip() {
  return (
    <section style={{ padding: '100px 48px', borderBottom: '0.5px solid rgba(255,255,255,0.06)' }}>
      <div style={{ maxWidth: 1240, margin: '0 auto' }}>
        <SectionLabel>02 · Trajectory Classification</SectionLabel>
        <h2 style={{ fontSize: 'clamp(28px, 3.5vw, 44px)', fontWeight: 500, letterSpacing: '-0.02em', maxWidth: 820, marginTop: 16, marginBottom: 56, lineHeight: 1.15 }}>
          Five states. Issued only after twelve weeks of signal history.
        </h2>
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 14,
        }}>
          {[
            { kind: 'SCALING', pct: '>40%', note: 'Revenue + hiring both trending up' },
            { kind: 'GROWING', pct: '20–40%', note: 'Steady expansion, stable discipline' },
            { kind: 'STABLE', pct: '±10%', note: 'No material change detected' },
            { kind: 'DETERIORATING', pct: '−15 to −30%', note: 'Multiple dimensions declining' },
            { kind: 'DISTRESSED', pct: '<−30%', note: 'Intervene within 30 days' },
          ].map((t) => (
            <div key={t.kind} style={{
              padding: '20px 18px', borderRadius: 14,
              background: TRAJECTORIES[t.kind].bg,
              border: `1px solid ${TRAJECTORIES[t.kind].fg}33`,
            }}>
              <TrajectoryBadge kind={t.kind} size="sm" animate={false} />
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 20, color: '#fff', marginTop: 14, fontWeight: 500 }}>
                {t.pct}
              </div>
              <div style={{ fontSize: 12, color: '#8A8A99', marginTop: 6, lineHeight: 1.5 }}>{t.note}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function AlertsGrid() {
  return (
    <section style={{ padding: '100px 48px', borderBottom: '0.5px solid rgba(255,255,255,0.06)', background: '#06060A' }}>
      <div style={{ maxWidth: 1240, margin: '0 auto' }}>
        <SectionLabel>03 · Event Alerts</SectionLabel>
        <h2 style={{ fontSize: 'clamp(28px, 3.5vw, 44px)', fontWeight: 500, letterSpacing: '-0.02em', maxWidth: 820, marginTop: 16, marginBottom: 16, lineHeight: 1.15 }}>
          Seven signals. Each one has a pre-mapped action.
        </h2>
        <p style={{ fontSize: 15, color: '#8A8A99', marginBottom: 56, maxWidth: 640 }}>
          Delivered via WhatsApp to business owners, via webhook to lenders.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
          {ALERT_TYPES.map(a => (
            <div key={a.key} style={{
              position: 'relative', padding: '22px 22px 22px 26px',
              background: '#111118', borderRadius: 12,
              border: '0.5px solid rgba(255,255,255,0.06)',
              overflow: 'hidden',
            }}>
              <div style={{
                position: 'absolute', left: 0, top: 0, bottom: 0, width: 3,
                background: a.color, boxShadow: `0 0 12px ${a.color}88`,
              }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 500, color: '#fff' }}>{a.name}</div>
                <span style={{
                  fontFamily: 'var(--font-mono)', fontSize: 9,
                  padding: '2px 8px', borderRadius: 999,
                  background: a.color + '18', color: a.color, letterSpacing: '0.1em',
                }}>{a.sev === 'pos' ? 'POSITIVE' : a.sev === 'warn' ? 'WARNING' : 'CRITICAL'}</span>
              </div>
              <div style={{ fontSize: 12.5, color: '#8A8A99', marginTop: 8, lineHeight: 1.55 }}>{a.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function AnatomySection() {
  const { accent } = React.useContext(ThemeCtx);
  const biz = BUSINESSES.find(b => b.id === 'b5'); // Nagpur Auto — deteriorating
  const events = EVENTS.b5;
  const hist = HISTORY.b5;
  const pb = ACTION_PLAYBOOKS.revenue_cliff;
  return (
    <section style={{ padding: '120px 48px', borderBottom: '0.5px solid rgba(255,255,255,0.06)' }}>
      <div style={{ maxWidth: 1240, margin: '0 auto' }}>
        <SectionLabel>04 · Anatomy of a signal</SectionLabel>
        <h2 style={{ fontSize: 'clamp(28px, 3.5vw, 44px)', fontWeight: 500, letterSpacing: '-0.02em', maxWidth: 820, marginTop: 16, marginBottom: 16, lineHeight: 1.15 }}>
          One business. Twelve weeks. Three events. One action.
        </h2>
        <p style={{ fontSize: 15, color: '#8A8A99', marginBottom: 44, maxWidth: 720 }}>
          A live example from the Pragma fabric — how a deteriorating trajectory becomes a concrete, rupee-quantified action before the quarter closes.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 18 }}>
          {/* left: annotated chart */}
          <div style={{ padding: 28, background: '#0F0F15', border: '0.5px solid rgba(255,255,255,0.06)', borderRadius: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 18 }}>
              <div>
                <div style={{ fontSize: 14, color: '#fff', fontWeight: 500 }}>{biz.name}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#6a6a7a', marginTop: 3, letterSpacing: '0.04em' }}>{biz.gstin} · {biz.city}</div>
              </div>
              <TrajectoryBadge kind={biz.traj} size="sm" animate={false} />
            </div>
            <AnnotatedChart data={hist} events={events} accent={accent} />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginTop: 18 }}>
              {events.map((e, i) => {
                const at = ALERT_TYPES.find(t => t.key === e.type);
                return (
                  <div key={i} style={{ padding: '10px 12px', background: '#06060A', borderRadius: 8, border: `1px solid ${at.color}33` }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: at.color, letterSpacing: '0.12em' }}>W{e.week} · {at.sev.toUpperCase()}</div>
                    <div style={{ fontSize: 12, color: '#fff', marginTop: 4, fontWeight: 500 }}>{at.name}</div>
                    <div style={{ fontSize: 10.5, color: '#8A8A99', marginTop: 3, fontFamily: 'var(--font-mono)' }}>{e.date}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* right: action card */}
          <ActionCard type="revenue_cliff" />
        </div>
      </div>
    </section>
  );
}

function AnnotatedChart({ data, events, accent }) {
  const w = 680, h = 220, pad = 20;
  const xs = i => pad + (i / (data.length - 1)) * (w - pad * 2);
  const ys = v => h - pad - (v / 100) * (h - pad * 2);
  const path = data.map((v, i) => `${i===0?'M':'L'}${xs(i).toFixed(1)},${ys(v).toFixed(1)}`).join(' ');
  const area = path + ` L${xs(data.length-1)},${h-pad} L${xs(0)},${h-pad} Z`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 220, display: 'block' }}>
      <defs>
        <linearGradient id="ana-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity="0.3"/>
          <stop offset="100%" stopColor={accent} stopOpacity="0"/>
        </linearGradient>
      </defs>
      {[25,50,75].map(g => <line key={g} x1={pad} x2={w-pad} y1={ys(g)} y2={ys(g)} stroke="rgba(255,255,255,0.04)" strokeDasharray="2 3"/>)}
      {[25,50,75].map(g => <text key={g} x={w-pad+6} y={ys(g)+3} fontSize="9" fill="#4a4a55" fontFamily="var(--font-mono)">{g}</text>)}
      <path d={area} fill="url(#ana-grad)"/>
      <path d={path} fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 6px ${accent}66)` }}/>
      {events.map((e, i) => {
        const at = ALERT_TYPES.find(t => t.key === e.type);
        const x = xs(e.week), y = ys(data[e.week]);
        return (
          <g key={i}>
            <line x1={x} x2={x} y1={y} y2={pad+8} stroke={at.color} strokeWidth="1" strokeDasharray="2 2" opacity="0.6"/>
            <circle cx={x} cy={y} r="5" fill="#0F0F15" stroke={at.color} strokeWidth="2"/>
            <circle cx={x} cy={y} r="2" fill={at.color}/>
            <rect x={x-9} y={pad-2} width="18" height="14" rx="3" fill={at.color}/>
            <text x={x} y={pad+8} fontSize="9" fill="#fff" fontFamily="var(--font-mono)" textAnchor="middle" fontWeight="600">W{e.week}</text>
          </g>
        );
      })}
      {[0, data.length-1].map(i => (
        <text key={i} x={xs(i)} y={h-4} fontSize="9" fill="#4a4a55" fontFamily="var(--font-mono)" textAnchor={i===0?'start':'end'}>{i===0?'12 weeks ago':'today'}</text>
      ))}
    </svg>
  );
}

function ActionCard({ type, compact = false }) {
  const { accent } = React.useContext(ThemeCtx);
  const pb = ACTION_PLAYBOOKS[type];
  const at = ALERT_TYPES.find(t => t.key === type);
  if (!pb || !at) return null;
  const diffColor = pb.difficulty === 'easy' ? accent : pb.difficulty === 'hard' ? '#E24B4A' : '#EF9F27';
  return (
    <div style={{
      padding: 28, borderRadius: 16,
      background: `linear-gradient(160deg, ${at.color}12 0%, #0F0F15 50%)`,
      border: `1px solid ${at.color}44`,
      display: 'flex', flexDirection: 'column',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: at.color, letterSpacing: '0.18em' }}>
          ⟶ PRE-MAPPED ACTION
        </div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#6a6a7a', letterSpacing: '0.1em' }}>{pb.timeline.toUpperCase()}</div>
      </div>
      <div style={{ fontSize: 20, fontWeight: 500, color: '#fff', letterSpacing: '-0.01em', lineHeight: 1.35, marginBottom: 10 }}>
        {pb.headline}
      </div>
      <div style={{
        padding: '10px 14px', background: 'rgba(0,0,0,0.3)', borderRadius: 8,
        fontFamily: 'var(--font-mono)', fontSize: 12, color: at.color,
        marginBottom: 18, border: `0.5px solid ${at.color}33`,
      }}>
        ₹ {at.rupee}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
        {pb.steps.map((s, i) => (
          <div key={i} style={{ display: 'flex', gap: 14, fontSize: 13, color: '#c0c0cc', lineHeight: 1.55 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: at.color, flexShrink: 0, width: 16, paddingTop: 1 }}>0{i+1}</span>
            {s}
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 16, borderTop: '0.5px solid rgba(255,255,255,0.06)' }}>
        <div style={{ padding: '4px 10px', borderRadius: 6, background: 'rgba(255,255,255,0.04)', fontSize: 11, color: '#a0a0af', display: 'flex', gap: 6, alignItems: 'center' }}>
          <span style={{ color: '#6a6a7a' }}>Owner:</span> {pb.who}
        </div>
        <div style={{ padding: '4px 10px', borderRadius: 6, background: 'rgba(255,255,255,0.04)', fontSize: 11, color: diffColor, textTransform: 'capitalize' }}>
          {pb.difficulty}
        </div>
      </div>
    </div>
  );
}

window.ActionCard = ActionCard;

function WhoUses() {
  const { accent } = React.useContext(ThemeCtx);
  const groups = [
    {
      title: 'Lenders',
      subtitle: 'Banks · NBFCs · Fintechs',
      points: [
        'Auto-approve within the risk envelope',
        'Forward-default probability on every borrower',
        'Portfolio-wide distress alerts before NPA',
      ],
      icon: <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M2 8l8-5 8 5M4 8v9h12V8M8 17v-5h4v5" stroke={accent} strokeWidth="1.5" strokeLinejoin="round"/></svg>,
    },
    {
      title: 'Business Owners',
      subtitle: 'Proprietors · CEOs · CFOs',
      points: [
        'Your own BVI, updated every Sunday',
        'WhatsApp alerts with recommended actions',
        'Pre-qualified credit offers based on score',
      ],
      icon: <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="7" r="3.5" stroke={accent} strokeWidth="1.5"/><path d="M3 17c0-3.3 3.1-6 7-6s7 2.7 7 6" stroke={accent} strokeWidth="1.5" strokeLinecap="round"/></svg>,
    },
    {
      title: 'Field Agents',
      subtitle: 'Loan officers · Recovery teams',
      points: [
        'Daily visit queue ranked by FDP',
        'Pre-mapped intervention scripts',
        'Real-time BVI pulled on site visit',
      ],
      icon: <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M10 2c3.3 0 6 2.6 6 5.8 0 4.3-6 10.2-6 10.2s-6-5.9-6-10.2C4 4.6 6.7 2 10 2z" stroke={accent} strokeWidth="1.5"/><circle cx="10" cy="8" r="2" stroke={accent} strokeWidth="1.5"/></svg>,
    },
  ];
  return (
    <section style={{ padding: '100px 48px', borderBottom: '0.5px solid rgba(255,255,255,0.06)' }}>
      <div style={{ maxWidth: 1240, margin: '0 auto' }}>
        <SectionLabel>04 · Built for three sides of the same transaction</SectionLabel>
        <h2 style={{ fontSize: 'clamp(28px, 3.5vw, 44px)', fontWeight: 500, letterSpacing: '-0.02em', marginTop: 16, marginBottom: 56, lineHeight: 1.15 }}>
          Who uses Pragma.
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 18 }}>
          {groups.map(g => (
            <div key={g.title} style={{
              padding: '32px 28px', background: '#0F0F14',
              border: '0.5px solid rgba(255,255,255,0.06)', borderRadius: 16,
              minHeight: 280,
            }}>
              <div style={{
                width: 40, height: 40, borderRadius: 10,
                background: `${accent}15`, border: `1px solid ${accent}33`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                marginBottom: 22,
              }}>{g.icon}</div>
              <div style={{ fontSize: 22, fontWeight: 500, color: '#fff', letterSpacing: '-0.01em' }}>{g.title}</div>
              <div style={{ fontSize: 12, color: '#6a6a7a', marginTop: 4, marginBottom: 24, fontFamily: 'var(--font-mono)', letterSpacing: '0.05em' }}>{g.subtitle}</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {g.points.map(p => (
                  <div key={p} style={{ display: 'flex', gap: 10, fontSize: 13.5, color: '#c0c0cc', lineHeight: 1.5 }}>
                    <span style={{ color: accent, flexShrink: 0, marginTop: 2 }}>→</span>
                    {p}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function LandingFooter() {
  const { accent } = React.useContext(ThemeCtx);
  return (
    <footer style={{ padding: '60px 48px 48px', background: '#06060A' }}>
      <div style={{ maxWidth: 1240, margin: '0 auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 48, paddingBottom: 48, borderBottom: '0.5px solid rgba(255,255,255,0.06)' }}>
          <div>
            <LogoLockup accent={accent} />
            <div style={{ fontSize: 12, color: '#6a6a7a', marginTop: 14, lineHeight: 1.6, maxWidth: 220 }}>
              SME Future Intelligence Layer · Regulated by RBI as a registered Account Aggregator partner.
            </div>
          </div>
          {[
            { t: 'Product', l: ['BVI', 'FDP', 'Trajectory', 'Alerts', 'API'] },
            { t: 'For', l: ['Banks', 'NBFCs', 'MSMEs', 'Field agents', 'Regulators'] },
            { t: 'Company', l: ['About', 'Methodology', 'Security', 'Careers', 'Contact'] },
          ].map(c => (
            <div key={c.t}>
              <div style={{ fontSize: 11, color: '#6a6a7a', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 16 }}>{c.t}</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {c.l.map(x => <a key={x} style={{ fontSize: 13, color: '#c0c0cc', cursor: 'pointer' }}>{x}</a>)}
              </div>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#4a4a55', fontFamily: 'var(--font-mono)', letterSpacing: '0.1em', paddingTop: 24 }}>
          <span>© 2026 PRAGMA INTELLIGENCE PVT LTD</span>
          <span>BUILT IN BENGALURU · MUMBAI · NEW DELHI</span>
        </div>
      </div>
    </footer>
  );
}

window.Landing = Landing;
window.LogoLockup = LogoLockup;
window.ghostBtn = ghostBtn;
window.solidBtn = solidBtn;
