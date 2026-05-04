import React from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { GlobalBackground } from './components/GlobalBackground';
import { ThemeCtx } from './ThemeCtx';
import { AuthProvider } from './context/AuthContext';
import { PrivateRoute } from './components/PrivateRoute';


import { LoadingScreen }  from './screens/loading';
import { Landing }        from './screens/landing';
import { Dashboard }      from './screens/dashboard';
import { MobileApp }      from './screens/mobile';
import { AgentScreen }    from './screens/agent';
import { InsightScreen }  from './screens/insight';
import { ErrorBoundary }  from './components/ErrorBoundary';

import { SignIn }         from './pages/SignIn';
import { ProductPage }    from './pages/ProductPage';
import { LendersPage }    from './pages/LendersPage';
import { MSMEsPage }      from './pages/MSMEsPage';
import { MethodologyPage }from './pages/MethodologyPage';
import { CareersPage }    from './pages/CareersPage';
import { InfoPage }       from './pages/InfoPages';
import { PilotScreen }    from './screens/Pilot';
import { BacktestScreen } from './screens/Backtest';

const TWEAK_DEFAULTS = { accentHue: 126, density: 'comfortable', fontPair: 'inter', appDark: false };

function hueToAccent(h) { return `oklch(0.62 0.14 ${h})`; }

function fontStack(pair) {
  if (pair === 'spaceplex') return { sans: `'Space Grotesk', system-ui, sans-serif`, mono: `'IBM Plex Mono', ui-monospace, monospace` };
  if (pair === 'plex')      return { sans: `'IBM Plex Sans', system-ui, sans-serif`, mono: `'IBM Plex Mono', ui-monospace, monospace` };
  return { sans: `'Inter Tight', system-ui, sans-serif`, mono: `'JetBrains Mono', ui-monospace, monospace` };
}

// Maps legacy screen names → URL paths (for go() compatibility with existing screens)
function useGo() {
  const navigate = useNavigate();
  return (screen) => {
    const map = {
      loading: '/', landing: '/', dashboard: '/dashboard', mobile: '/mobile',
      agent: '/agent', insight: '/insight', signin: '/signin',
      pilot: '/pilot', backtest: '/backtest',
      product: '/product', lenders: '/lenders', msmes: '/msmes',
      methodology: '/methodology', careers: '/careers',
      docs: '/docs', about: '/about', security: '/security', contact: '/contact',
    };
    navigate(map[screen] ?? `/${screen}`);
    window.scrollTo(0, 0);
  };
}

// ── Thin route wrappers inject `go` so existing screens need no changes ──────
function LandingRoute()   { const go = useGo(); return <Landing go={go} />; }
function InsightRoute()   { const go = useGo(); return <ErrorBoundary><InsightScreen go={go} /></ErrorBoundary>; }
function AgentRoute()     { const go = useGo(); return <AgentScreen go={go} />; }
function MobileRoute()    { const go = useGo(); return <MobileApp go={go} />; }
function PilotRoute()     { const go = useGo(); return <PilotScreen go={go} />; }
function BacktestRoute()  { const go = useGo(); return <BacktestScreen go={go} />; }
function DashboardRoute({ currentBiz, setCurrentBiz }) {
  const go = useGo();
  return (
    <ErrorBoundary>
      <Dashboard go={go} currentBiz={currentBiz} setCurrentBiz={setCurrentBiz} />
    </ErrorBoundary>
  );
}

// ── AppShell — holds routes + dev overlays ────────────────────────────────────
function AppShell({ tweaks, setTweak, tweaksOpen, setTweaksOpen }) {
  const { accent } = React.useContext(ThemeCtx);
  const location = useLocation();
  const [currentBiz, setCurrentBiz] = React.useState(null);
  const [booting, setBooting] = React.useState(true);

  if (booting) {
    return (
      <LoadingScreen onDone={() => setBooting(false)} />
    );
  }

  const hideDev = ['/signin'].includes(location.pathname);

  return (
    <>
      <GlobalBackground>
        <Routes>
          <Route path="/"            element={<LandingRoute />} />
          <Route path="/dashboard"   element={<PrivateRoute><DashboardRoute currentBiz={currentBiz} setCurrentBiz={setCurrentBiz} /></PrivateRoute>} />
          <Route path="/mobile"      element={<PrivateRoute allowedRoles={['msme_user','owner']}><MobileRoute /></PrivateRoute>} />
          <Route path="/agent"       element={<PrivateRoute allowedRoles={['field_agent','owner','nbfc_manager']}><AgentRoute /></PrivateRoute>} />
          <Route path="/pilot"       element={<PrivateRoute><PilotRoute /></PrivateRoute>} />
          <Route path="/backtest"    element={<PrivateRoute><BacktestRoute /></PrivateRoute>} />
          <Route path="/insight"     element={<InsightRoute />} />
          <Route path="/signin"      element={<SignIn />} />
          <Route path="/product"     element={<ProductPage />} />
          <Route path="/lenders"     element={<LendersPage />} />
          <Route path="/msmes"       element={<MSMEsPage />} />
          <Route path="/methodology" element={<MethodologyPage />} />
          <Route path="/careers"     element={<CareersPage />} />
          <Route path="/docs"        element={<InfoPage type="docs" />} />
          <Route path="/about"       element={<InfoPage type="about" />} />
          <Route path="/security"    element={<InfoPage type="security" />} />
          <Route path="/contact"     element={<InfoPage type="contact" />} />
          <Route path="*"            element={<Navigate to="/" replace />} />
        </Routes>
      </GlobalBackground>

      {!hideDev && <TopRouteBar />}
      {tweaksOpen && (
        <TweaksPanel tweaks={tweaks} setTweak={setTweak} accent={accent} onClose={() => setTweaksOpen(false)} />
      )}
    </>
  );
}

// ── Root App — providers + theme ──────────────────────────────────────────────
export default function App() {
  const [tweaks, setTweaks] = React.useState(TWEAK_DEFAULTS);
  const [tweaksOpen, setTweaksOpen] = React.useState(false);

  const accent = hueToAccent(tweaks.accentHue);
  const fonts  = fontStack(tweaks.fontPair);

  React.useEffect(() => {
    document.documentElement.style.setProperty('--accent',    accent);
    document.documentElement.style.setProperty('--font-sans', fonts.sans);
    document.documentElement.style.setProperty('--font-mono', fonts.mono);
  }, [accent, fonts.sans, fonts.mono]);

  React.useEffect(() => {
    const handler = (e) => {
      const d = e.data || {};
      if (d.type === '__activate_edit_mode')   setTweaksOpen(true);
      if (d.type === '__deactivate_edit_mode') setTweaksOpen(false);
    };
    window.addEventListener('message', handler);
    window.parent.postMessage({ type: '__edit_mode_available' }, '*');
    return () => window.removeEventListener('message', handler);
  }, []);

  const setTweak = (k, v) => {
    setTweaks(prev => ({ ...prev, [k]: v }));
    window.parent.postMessage({ type: '__edit_mode_set_keys', edits: { [k]: v } }, '*');
  };

  const ctx = { accent, density: tweaks.density, font: tweaks.fontPair, appDark: tweaks.appDark };

  return (
    <AuthProvider>
      <ThemeCtx.Provider value={ctx}>
        <AppShell
          tweaks={tweaks}
          setTweak={setTweak}
          tweaksOpen={tweaksOpen}
          setTweaksOpen={setTweaksOpen}
        />
      </ThemeCtx.Provider>
    </AuthProvider>
  );
}

// ── TopRouteBar — dev navigation pill ────────────────────────────────────────
function TopRouteBar() {
  const { accent } = React.useContext(ThemeCtx);
  const navigate   = useNavigate();
  const location   = useLocation();
  const devRoutes  = [
    { path: '/',          label: 'Landing'    },
    { path: '/dashboard', label: 'Dashboard'  },
    { path: '/mobile',    label: 'Mobile'     },
    { path: '/agent',     label: 'Field Visit'},
    { path: '/insight',   label: 'Insight'    },
    { path: '/pilot',     label: 'Pilot'      },
    { path: '/backtest',  label: 'Backtest'   },
  ];
  return (
    <div style={{
      position: 'fixed', bottom: 20, left: '50%', transform: 'translateX(-50%)',
      zIndex: 1000, display: 'flex', gap: 2, padding: 4,
      background: 'rgba(17,17,24,0.88)', backdropFilter: 'blur(16px)',
      border: '0.5px solid rgba(255,255,255,0.1)', borderRadius: 999,
      boxShadow: '0 10px 40px rgba(0,0,0,0.6)',
    }}>
      {devRoutes.map(r => {
        const active = location.pathname === r.path;
        return (
          <button key={r.path} onClick={() => navigate(r.path)} style={{
            padding: '8px 16px', borderRadius: 999, border: 'none',
            background: active ? accent : 'transparent',
            color: active ? '#fff' : '#a0a0af',
            fontSize: 12, fontWeight: 500, cursor: 'pointer',
            fontFamily: 'var(--font-sans)', letterSpacing: '0.02em',
            transition: 'background .15s, color .15s',
          }}>{r.label}</button>
        );
      })}
    </div>
  );
}

// ── TweaksPanel — design overrides ────────────────────────────────────────────
function TweaksPanel({ tweaks, setTweak, accent, onClose }) {
  return (
    <div style={{
      position: 'fixed', right: 20, bottom: 80, width: 300, zIndex: 1100,
      background: '#0F0F14', border: '0.5px solid rgba(255,255,255,0.1)',
      borderRadius: 14, padding: 18, color: '#fff',
      boxShadow: '0 20px 60px rgba(0,0,0,0.6)', fontFamily: 'var(--font-sans)',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 500, letterSpacing: '0.04em' }}>Tweaks</div>
        <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: '#6a6a7a', fontSize: 16, cursor: 'pointer' }}>✕</button>
      </div>

      <div style={{ marginBottom: 18 }}>
        <div style={{ fontSize: 11, color: '#8A8A99', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Accent hue</div>
        <input type="range" min="0" max="360" value={tweaks.accentHue}
          onChange={e => setTweak('accentHue', +e.target.value)}
          style={{ width: '100%', accentColor: accent }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 10, color: '#6a6a7a', fontFamily: 'var(--font-mono)' }}>
          <span>hue: {tweaks.accentHue}°</span>
          <span style={{ width: 16, height: 16, borderRadius: '50%', background: accent, boxShadow: `0 0 8px ${accent}`, display: 'inline-block' }} />
        </div>
      </div>

      <div style={{ marginBottom: 18 }}>
        <div style={{ fontSize: 11, color: '#8A8A99', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.1em' }}>App theme</div>
        <div style={{ display: 'flex', gap: 6 }}>
          {[['Dark', true], ['Light', false]].map(([label, v]) => {
            const on = tweaks.appDark === v;
            return (
              <button key={label} onClick={() => setTweak('appDark', v)} style={{
                flex: 1, padding: '8px 10px', fontSize: 12, borderRadius: 8, cursor: 'pointer',
                background: on ? accent : 'transparent',
                border: `0.5px solid ${on ? accent : 'rgba(255,255,255,0.12)'}`,
                color: on ? '#fff' : '#a0a0af',
              }}>{label}</button>
            );
          })}
        </div>
      </div>

      <div style={{ marginBottom: 18 }}>
        <div style={{ fontSize: 11, color: '#8A8A99', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Font pairing</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {[['inter','Inter Tight + JetBrains Mono'],['spaceplex','Space Grotesk + Plex Mono'],['plex','IBM Plex Sans + Plex Mono']].map(([k, label]) => {
            const on = tweaks.fontPair === k;
            return (
              <button key={k} onClick={() => setTweak('fontPair', k)} style={{
                padding: '8px 12px', fontSize: 12, textAlign: 'left', borderRadius: 8, cursor: 'pointer',
                background: on ? 'rgba(255,255,255,0.06)' : 'transparent',
                border: `0.5px solid ${on ? accent : 'rgba(255,255,255,0.1)'}`,
                color: on ? '#fff' : '#a0a0af',
              }}>{label}</button>
            );
          })}
        </div>
      </div>

      <div>
        <div style={{ fontSize: 11, color: '#8A8A99', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Card density</div>
        <div style={{ display: 'flex', gap: 6 }}>
          {[['Comfortable','comfortable'],['Compact','compact']].map(([label, v]) => {
            const on = tweaks.density === v;
            return (
              <button key={v} onClick={() => setTweak('density', v)} style={{
                flex: 1, padding: '8px 10px', fontSize: 12, borderRadius: 8, cursor: 'pointer',
                background: on ? accent : 'transparent',
                border: `0.5px solid ${on ? accent : 'rgba(255,255,255,0.12)'}`,
                color: on ? '#fff' : '#a0a0af',
              }}>{label}</button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
