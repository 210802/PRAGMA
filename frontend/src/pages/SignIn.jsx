import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ThemeCtx } from '../ThemeCtx';
import { useAuth } from '../context/AuthContext';
import { LogoLockup } from '../components/shared';

const BG    = '#0A0A0F';
const CARD  = '#111118';
const BORDER = 'rgba(255,255,255,0.08)';

export function SignIn() {
  const { accent }  = React.useContext(ThemeCtx);
  const { signIn, isLoading } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const [email,    setEmail]    = React.useState('');
  const [password, setPassword] = React.useState('');
  const [error,    setError]    = React.useState('');
  const [loading,  setLoading]  = React.useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email.trim() || !password.trim()) return;
    setLoading(true);
    setError('');
    try {
      const result = await signIn(email.trim(), password);
      navigate(result.redirect || from, { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid credentials');
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: BG, display: 'flex', color: '#fff' }}>
      {/* Left panel — branding */}
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
        padding: '48px 56px', background: 'linear-gradient(160deg, #0F0F15 0%, #0A0A0F 60%)',
        borderRight: `0.5px solid ${BORDER}`,
      }}>
        <LogoLockup accent={accent} />
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: accent, letterSpacing: '0.18em', marginBottom: 20 }}>
            SME FUTURE INTELLIGENCE LAYER
          </div>
          <h1 style={{ fontSize: 'clamp(32px, 3vw, 48px)', fontWeight: 500, letterSpacing: '-0.02em', lineHeight: 1.1, marginBottom: 20 }}>
            Predictive intelligence<br />for MSME lending.
          </h1>
          <p style={{ fontSize: 14, color: '#8A8A99', lineHeight: 1.65, maxWidth: 400 }}>
            Real-time signals from GST, EPFO, geo-data and payments — synthesised into automated credit decisions before defaults happen.
          </p>
          <div style={{ display: 'flex', gap: 32, marginTop: 48 }}>
            {[{ v: '11.2M', l: 'MSMEs monitored' }, { v: '40+', l: 'signals ingested' }, { v: '180d', l: 'forward horizon' }].map(s => (
              <div key={s.l}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 500, color: '#fff' }}>{s.v}</div>
                <div style={{ fontSize: 11, color: '#6a6a7a', textTransform: 'uppercase', letterSpacing: '0.12em', marginTop: 3 }}>{s.l}</div>
              </div>
            ))}
          </div>
        </div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#3a3a45', letterSpacing: '0.1em' }}>
          PRAGMA · v4.3.0 · LIVE · {new Date().getFullYear()}
        </div>
      </div>

      {/* Right panel — email/password form */}
      <div style={{ width: 520, flexShrink: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '56px 64px' }}>
        <div style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 26, fontWeight: 500, letterSpacing: '-0.01em', marginBottom: 6 }}>Sign in</h2>
          <p style={{ fontSize: 13, color: '#8A8A99' }}>Access your Pragma dashboard.</p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 11, color: '#8A8A99', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@organisation.com"
              autoFocus
              required
              style={{
                padding: '13px 14px', background: CARD,
                border: `0.5px solid ${error ? 'rgba(226,75,74,0.5)' : BORDER}`,
                borderRadius: 10, color: '#fff', fontSize: 13,
                fontFamily: 'var(--font-sans)', outline: 'none',
                transition: 'border-color .15s',
              }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 11, color: '#8A8A99', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              style={{
                padding: '13px 14px', background: CARD,
                border: `0.5px solid ${error ? 'rgba(226,75,74,0.5)' : BORDER}`,
                borderRadius: 10, color: '#fff', fontSize: 13,
                fontFamily: 'var(--font-sans)', outline: 'none',
                transition: 'border-color .15s',
              }}
            />
          </div>

          {error && <div style={{ fontSize: 12, color: '#E24B4A', lineHeight: 1.5 }}>{error}</div>}

          <button
            type="submit"
            disabled={!email.trim() || !password.trim() || loading}
            style={{
              padding: '13px', background: accent, border: 'none',
              borderRadius: 10, color: '#fff', fontSize: 14, fontWeight: 500,
              cursor: (!email.trim() || !password.trim() || loading) ? 'not-allowed' : 'pointer',
              opacity: (!email.trim() || !password.trim() || loading) ? 0.5 : 1,
              fontFamily: 'var(--font-sans)',
              boxShadow: (email.trim() && password.trim() && !loading) ? `0 4px 20px ${accent}44` : 'none',
              transition: 'opacity .15s, box-shadow .15s',
            }}
          >
            {loading ? 'Signing in…' : 'Sign in →'}
          </button>
        </form>

        <div style={{ marginTop: 32, paddingTop: 24, borderTop: `0.5px solid ${BORDER}`, fontSize: 12, color: '#6a6a7a', lineHeight: 1.55 }}>
          Demo accounts: <span style={{ fontFamily: 'var(--font-mono)', color: '#8A8A99' }}>admin@pragma.in · lender@pragma.in · agent@pragma.in · msme@pragma.in</span>
          <br />Password for all demo accounts: <span style={{ fontFamily: 'var(--font-mono)', color: '#8A8A99' }}>pragma2026</span>
          <br /><br />
          Don't have access?{' '}
          <button onClick={() => navigate('/')} style={{ background: 'none', border: 'none', color: accent, cursor: 'pointer', fontSize: 12, padding: 0 }}>
            Request API access →
          </button>
        </div>
      </div>
    </div>
  );
}
