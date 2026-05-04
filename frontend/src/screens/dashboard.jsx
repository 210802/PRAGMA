import React from 'react';
import { ThemeCtx } from '../ThemeCtx';
import { ALERT_TYPES } from '../components/data';
import { AuthCtx } from '../context/AuthContext';
import { TrajectoryBadge, BVIGauge, SubScoreBar, OrganicBlob, ScrambleText } from '../components/effects';
import { ActionCard, LogoLockup, ghostBtn, solidBtn } from '../components/shared';
import { apiGet, apiPost, apiPatch } from '../lib/api';

function EventSparkline({ data, events, accent, width = 440, height = 120 }) {
  const pad = 14;
  const xs = i => pad + (i / (data.length - 1)) * (width - pad * 2);
  const ys = v => height - pad - (v / 100) * (height - pad * 2);
  const path = data.map((v, i) => `${i===0?'M':'L'}${xs(i).toFixed(1)},${ys(v).toFixed(1)}`).join(' ');
  const area = path + ` L${xs(data.length-1)},${height-pad} L${xs(0)},${height-pad} Z`;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height, display: 'block' }}>
      <defs>
        <linearGradient id="esp-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity="0.35"/>
          <stop offset="100%" stopColor={accent} stopOpacity="0"/>
        </linearGradient>
      </defs>
      {[25,50,75].map(g => <line key={g} x1={pad} x2={width-pad} y1={ys(g)} y2={ys(g)} stroke="rgba(255,255,255,0.04)" strokeDasharray="2 3"/>)}
      <path d={area} fill="url(#esp-grad)"/>
      <path d={path} fill="none" stroke={accent} strokeWidth="1.8" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 6px ${accent}66)` }}/>
      {events.map((e, i) => {
        const at = ALERT_TYPES.find(t => t.key === e.type);
        const x = xs(e.week), y = ys(data[e.week]);
        return (
          <g key={i}>
            <line x1={x} x2={x} y1={y} y2={pad+4} stroke={at.color} strokeWidth="1" strokeDasharray="2 2" opacity="0.5"/>
            <circle cx={x} cy={y} r="4" fill="#111118" stroke={at.color} strokeWidth="1.8"/>
            <circle cx={x} cy={y} r="1.6" fill={at.color}/>
          </g>
        );
      })}
      <circle cx={xs(data.length-1)} cy={ys(data[data.length-1])} r="3" fill={accent}/>
    </svg>
  );
}

export function Dashboard({ go, currentBiz, setCurrentBiz }) {
  const [loading, setLoading] = React.useState(true);
  const [view, setView] = React.useState('portfolio');
  const [nav, setNav] = React.useState('portfolio');
  const { accent, density } = React.useContext(ThemeCtx);

  const { user } = React.useContext(AuthCtx);
  const [apiBusinesses, setApiBusinesses] = React.useState([]);
  const [apiAlerts, setApiAlerts] = React.useState([]);
  const [apiShifts, setApiShifts] = React.useState([]);

  React.useEffect(() => {
    async function loadAll() {
      const [biz, alerts, shifts] = await Promise.all([
        apiGet('/api/businesses'),
        apiGet('/api/alerts?unresolved=true'),
        apiGet('/api/businesses/trajectory-changes'),
      ]);
      if (biz?.businesses?.length)  setApiBusinesses(biz.businesses);
      if (alerts?.alerts?.length)   setApiAlerts(alerts.alerts);
      if (shifts?.changes?.length)  setApiShifts(shifts.changes);
      setLoading(false);
    }
    const t = setTimeout(loadAll, 200);
    return () => clearTimeout(t);
  }, []);

  const openBiz = (b) => { setCurrentBiz(b); setView('detail'); };
  const backToPortfolio = () => setView('portfolio');

  async function resolveAlert(alertId) {
    await apiPatch(`/api/alerts/${alertId}/resolve`);
    setApiAlerts(prev => prev.filter(a => a.id !== alertId));
  }

  async function runScore(bizId) {
    const result = await apiPost('/api/score/run', { business_id: bizId });
    if (result) {
      setApiBusinesses(prev => prev.map(b => b.id === bizId ? { ...b, ...result, traj: result.traj || b.traj } : b));
    }
    return result;
  }

  return (
    <div style={{ display: 'flex', minHeight: '100%', background: '#0A0A0F', color: '#fff' }}>
      <DashSidebar nav={nav} setNav={setNav} go={go} accent={accent} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <DashTopbar accent={accent} />
        <div style={{ flex: 1, padding: density === 'compact' ? '24px 32px' : '32px 40px', overflow: 'auto' }}>
          {view === 'portfolio'
            ? <PortfolioView
                loading={loading}
                openBiz={openBiz}
                accent={accent}
                density={density}
                businesses={apiBusinesses}
                alerts={apiAlerts}
                trajectoryShifts={apiShifts}
                onResolveAlert={resolveAlert}
                onRunScore={runScore}
              />
            : <BusinessDetail
                biz={currentBiz}
                onBack={backToPortfolio}
                accent={accent}
                alerts={apiAlerts}
                onResolveAlert={resolveAlert}
                onRunScore={runScore}
              />}
        </div>
      </div>
    </div>
  );
}

function DashSidebar({ nav, setNav, go, accent }) {
  const { user } = React.useContext(AuthCtx);
  const isManager = user && ['owner', 'nbfc_manager'].includes(user.role);

  const items = [
    { k: 'overview',    label: 'Overview',    icon: 'M4 14h6v6H4zM14 14h6v6h-6zM4 4h6v6H4zM14 4h6v6h-6z' },
    { k: 'portfolio',   label: 'Portfolio',   icon: 'M3 12h18M3 6h18M3 18h12' },
    { k: 'alerts',      label: 'Alerts',      icon: 'M12 3a6 6 0 016 6v4l1.5 3h-15L6 13V9a6 6 0 016-6zM9 19a3 3 0 006 0' },
    { k: 'businesses',  label: 'Businesses',  icon: 'M3 20V10l6-4 6 4v10M9 14h6' },
    { k: 'reports',     label: 'Reports',     icon: 'M5 3h9l5 5v13H5zM14 3v5h5M8 13h8M8 17h6' },
    { k: 'settings',    label: 'Settings',    icon: 'M12 9a3 3 0 100 6 3 3 0 000-6zM19 12a7 7 0 00-.1-1.2l2-1.5-2-3.4-2.3.9a7 7 0 00-2-1.2L14 3h-4l-.6 2.6a7 7 0 00-2 1.2L5.1 6 3 9.3l2 1.5a7 7 0 000 2.4l-2 1.5L5.1 18l2.3-.9a7 7 0 002 1.2L10 21h4l.6-2.6a7 7 0 002-1.2l2.3.9 2.1-3.3-2-1.5c.1-.4.1-.8.1-1.2z' },
  ];

  return (
    <aside style={{
      width: 224, flexShrink: 0, padding: '24px 0',
      borderRight: '0.5px solid rgba(255,255,255,0.06)',
      background: '#08080C', display: 'flex', flexDirection: 'column',
    }}>
      <div style={{ padding: '0 20px 24px', cursor: 'pointer' }} onClick={() => go('landing')}>
        <LogoLockup accent={accent} />
      </div>
      <div style={{ padding: '0 12px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        {items.map(it => {
          const active = nav === it.k;
          return (
            <button key={it.k} onClick={() => setNav(it.k)} style={{
              position: 'relative', textAlign: 'left', padding: '10px 12px 10px 14px',
              background: active ? 'rgba(255,255,255,0.04)' : 'transparent',
              border: 'none', borderRadius: 8,
              color: active ? '#fff' : '#8A8A99',
              fontSize: 13, fontWeight: 500, cursor: 'pointer',
              fontFamily: 'var(--font-sans)',
              display: 'flex', alignItems: 'center', gap: 12,
            }}>
              {active && <span style={{ position: 'absolute', left: 0, top: 8, bottom: 8, width: 2, borderRadius: 2, background: accent, boxShadow: `0 0 8px ${accent}` }} />}
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={active ? accent : 'currentColor'} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={it.icon} /></svg>
              {it.label}
            </button>
          );
        })}

        {/* Phase 3 tools */}
        <div style={{ margin: '10px 2px 6px', height: '0.5px', background: 'rgba(255,255,255,0.06)' }} />
        <div style={{ fontSize: 10, color: '#4a4a55', fontFamily: 'var(--font-mono)', letterSpacing: '0.14em', padding: '4px 14px 6px' }}>TOOLS</div>

        <button onClick={() => go('pilot')} style={{
          position: 'relative', textAlign: 'left', padding: '10px 12px 10px 14px',
          background: 'transparent', border: 'none', borderRadius: 8,
          color: '#8A8A99', fontSize: 13, fontWeight: 500, cursor: 'pointer',
          fontFamily: 'var(--font-sans)', display: 'flex', alignItems: 'center', gap: 12,
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
          </svg>
          Run Pilot
        </button>

        {isManager && (
          <button onClick={() => go('backtest')} style={{
            position: 'relative', textAlign: 'left', padding: '10px 12px 10px 14px',
            background: 'transparent', border: 'none', borderRadius: 8,
            color: '#8A8A99', fontSize: 13, fontWeight: 500, cursor: 'pointer',
            fontFamily: 'var(--font-sans)', display: 'flex', alignItems: 'center', gap: 12,
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 3h18v18H3zM3 9h18M9 21V9" />
            </svg>
            Historical Backtest
          </button>
        )}
      </div>

      <div style={{ marginTop: 'auto', padding: 16 }}>
        <div style={{
          padding: 14, borderRadius: 10,
          background: `linear-gradient(140deg, ${accent}1C, transparent)`,
          border: `1px solid ${accent}33`,
        }}>
          <div style={{ fontSize: 11, color: accent, fontFamily: 'var(--font-mono)', letterSpacing: '0.12em', marginBottom: 4 }}>● LIVE</div>
          <div style={{ fontSize: 12, color: '#c0c0cc', lineHeight: 1.5 }}>Next BVI refresh in <span style={{ fontFamily: 'var(--font-mono)', color: '#fff' }}>3d 14h</span></div>
        </div>
      </div>
    </aside>
  );
}

function DashTopbar({ accent }) {
  const { user } = React.useContext(AuthCtx);
  const initials = (user?.name || 'U').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  const displayName = user?.name || 'User';
  const displayOrg  = user?.role === 'owner' ? 'Admin' : user?.role === 'nbfc_manager' ? 'Lender' : 'Pragma';
  return (
    <header style={{
      height: 60, padding: '0 40px', display: 'flex', alignItems: 'center', gap: 24,
      borderBottom: '0.5px solid rgba(255,255,255,0.06)', background: '#08080C',
      flexShrink: 0,
    }}>
      <div style={{
        flex: 1, maxWidth: 560, display: 'flex', alignItems: 'center', gap: 10,
        padding: '8px 14px', background: '#111118',
        borderRadius: 8, border: '0.5px solid rgba(255,255,255,0.06)',
      }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6a6a7a" strokeWidth="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>
        <input placeholder="Search business by GSTIN or name…" style={{
          flex: 1, background: 'transparent', border: 'none', outline: 'none',
          color: '#fff', fontSize: 13, fontFamily: 'var(--font-sans)',
        }} />
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#4a4a55', padding: '2px 6px', border: '0.5px solid rgba(255,255,255,0.1)', borderRadius: 4 }}>⌘K</span>
      </div>
      <div style={{ flex: 1 }} />
      <button style={{
        width: 34, height: 34, borderRadius: 8, background: '#111118',
        border: '0.5px solid rgba(255,255,255,0.06)', color: '#a0a0af', cursor: 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative',
      }}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 3a6 6 0 016 6v4l1.5 3h-15L6 13V9a6 6 0 016-6z"/><path d="M9 19a3 3 0 006 0"/></svg>
      </button>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '4px 10px 4px 4px', borderRadius: 999,
        background: '#111118', border: '0.5px solid rgba(255,255,255,0.06)',
      }}>
        <div style={{
          width: 28, height: 28, borderRadius: '50%',
          background: `linear-gradient(135deg, ${accent}, ${accent}77)`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: '#fff', fontSize: 11, fontWeight: 600, fontFamily: 'var(--font-mono)',
        }}>{initials}</div>
        <div style={{ fontSize: 12, color: '#c0c0cc' }}>{displayName} · <span style={{ color: '#6a6a7a' }}>{displayOrg}</span></div>
      </div>
    </header>
  );
}

function PortfolioView({ loading, openBiz, accent, density, businesses = [], alerts = [], trajectoryShifts = [], onResolveAlert, onRunScore }) {
  const { user } = React.useContext(AuthCtx);
  const greetingName = user?.name?.split(' ')[0] || 'there';
  const avgBvi = businesses.length ? (businesses.reduce((s, b) => s + (b.bvi || 0), 0) / businesses.length).toFixed(1) : '—';
  const highRisk = businesses.filter(b => b.fdp > 0.6).length;
  const metrics = [
    { label: 'Monitored businesses',  v: businesses.length || '—', d: loading ? 'Loading…' : `${businesses.length} in portfolio`, pos: true },
    { label: 'Avg BVI (portfolio)',    v: avgBvi,  d: 'Score 0–100', pos: true, mono: true },
    { label: 'High-risk (FDP > 0.6)', v: highRisk || '—', d: 'FDP above 0.60', pos: false, mono: true },
    { label: 'Active alerts',         v: alerts.length || '—', d: 'Unresolved signals', pos: false, mono: true },
  ];

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
        <div>
          <div style={{ fontSize: 11, color: '#6a6a7a', fontFamily: 'var(--font-mono)', letterSpacing: '0.15em', marginBottom: 6 }}>PORTFOLIO · MSME · TIER-1</div>
          <h1 style={{ fontSize: 28, fontWeight: 500, letterSpacing: '-0.02em' }}>
            <ScrambleText text={`Good morning, ${greetingName}.`} speed={30} />
          </h1>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button style={ghostBtn()}>Export CSV</button>
          <button style={solidBtn(accent)}>+ New cohort</button>
        </div>
      </div>
      <p style={{ fontSize: 13.5, color: '#8A8A99', marginBottom: 28 }}>
        <ScrambleText text={`${trajectoryShifts.length} businesses changed trajectory since last score run.`} speed={28} delay={600} />
      </p>

      <div style={{
        display: 'flex', gap: 10, marginBottom: 22, padding: '14px 18px',
        background: '#0E0E14', border: '0.5px solid rgba(255,255,255,0.06)', borderRadius: 12,
        alignItems: 'center', overflow: 'hidden',
      }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#6a6a7a', letterSpacing: '0.15em', flexShrink: 0 }}>
          ⟶ TRAJECTORY SHIFTS · THIS WEEK
        </div>
        <div style={{ display: 'flex', gap: 10, overflow: 'auto', flex: 1 }}>
          {trajectoryShifts.length === 0 && !loading && (
            <div style={{ fontSize: 12, color: '#4a4a55', fontFamily: 'var(--font-mono)' }}>No shifts yet — add businesses and run scores to see changes.</div>
          )}
          {trajectoryShifts.map((s, i) => {
            const biz = businesses.find(b => b.id === s.business_id) || { id: s.business_id, name: s.name };
            const name = s.name || biz.name || 'Unknown';
            return (
              <div key={i} onClick={() => biz.bvi !== undefined && openBiz(biz)} style={{
                display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px',
                background: 'rgba(255,255,255,0.02)', borderRadius: 8, cursor: biz.bvi !== undefined ? 'pointer' : 'default',
                border: '0.5px solid rgba(255,255,255,0.04)', flexShrink: 0,
              }}>
                <span style={{ fontSize: 11, color: '#c0c0cc', maxWidth: 110, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span>
                <TrajectoryBadge kind={s.from} size="sm" animate={false} />
                <span style={{ color: '#4a4a55', fontSize: 10 }}>→</span>
                <TrajectoryBadge kind={s.to} size="sm" animate={false} />
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 28 }}>
        {metrics.map((m, i) => (
          <div key={m.label} style={{
            padding: density === 'compact' ? 18 : 22, background: '#111118',
            border: '0.5px solid rgba(255,255,255,0.06)', borderRadius: 12,
          }}>
            <div style={{ fontSize: 11, color: '#6a6a7a', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 14 }}>{m.label}</div>
            {loading
              ? <OrganicBlob height={32} seed={i} />
              : <div style={{ fontFamily: m.mono ? 'var(--font-mono)' : 'var(--font-sans)', fontSize: 30, fontWeight: 500, color: '#fff', letterSpacing: '-0.02em' }}>{m.v}</div>}
            <div style={{ fontSize: 11.5, marginTop: 10, color: m.pos ? accent : '#EF9F27', fontFamily: 'var(--font-mono)' }}>
              {m.d}
            </div>
          </div>
        ))}
      </div>

      <div style={{ background: '#0E0E14', borderRadius: 14, border: '0.5px solid rgba(255,255,255,0.06)', overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', padding: '14px 20px', borderBottom: '0.5px solid rgba(255,255,255,0.06)', gap: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 500 }}>Businesses</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#6a6a7a' }}>{businesses.length} businesses</div>
          <div style={{ flex: 1 }} />
          <FilterChip label="All sectors" accent={accent} />
          <FilterChip label="All trajectories" accent={accent} />
          <FilterChip label="FDP: any" accent={accent} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.3fr 1fr 1.2fr 1.3fr 0.9fr 1fr 80px', padding: '10px 20px', fontSize: 10.5, color: '#6a6a7a', textTransform: 'uppercase', letterSpacing: '0.1em', borderBottom: '0.5px solid rgba(255,255,255,0.04)' }}>
          <div>Business</div><div>GSTIN</div><div>Sector</div><div>BVI</div>
          <div>Trajectory</div><div>FDP</div><div>Updated</div><div />
        </div>

        {loading ? (
          <div style={{ padding: '8px 20px' }}>
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} style={{ padding: '12px 0', borderBottom: '0.5px solid rgba(255,255,255,0.03)' }}>
                <OrganicBlob height={density === 'compact' ? 20 : 28} seed={i} />
              </div>
            ))}
          </div>
        ) : businesses.length === 0 ? (
          <div style={{ padding: '56px 24px', textAlign: 'center', color: '#6a6a7a' }}>
            <div style={{ fontSize: 32, marginBottom: 14 }}>◌</div>
            <div style={{ fontSize: 15, fontWeight: 500, color: '#c0c0cc', marginBottom: 8 }}>No businesses yet</div>
            <div style={{ fontSize: 13, lineHeight: 1.6 }}>Add a business via the API or use <span style={{ fontFamily: 'var(--font-mono)', color: '#a0a0af' }}>POST /api/businesses</span> to get started.</div>
          </div>
        ) : businesses.map((b) => (
          <BusinessRow key={b.id} b={b} onClick={() => openBiz(b)} accent={accent} dense={density === 'compact'} />
        ))}
      </div>
    </div>
  );
}

function FilterChip({ label, accent }) {
  return (
    <button style={{
      padding: '6px 12px', borderRadius: 6, background: '#111118',
      border: '0.5px solid rgba(255,255,255,0.08)', color: '#c0c0cc',
      fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
      fontFamily: 'var(--font-sans)',
    }}>
      {label}
      <svg width="10" height="10" viewBox="0 0 10 10"><path d="M2 3.5l3 3 3-3" stroke="currentColor" strokeWidth="1.4" fill="none"/></svg>
    </button>
  );
}

function BusinessRow({ b, onClick, accent, dense }) {
  const fdp = b.fdp ?? 0;
  const bvi = b.bvi ?? 0;
  const traj = b.trajectory || b.traj || 'STABLE';
  const fdpColor = fdp > 0.6 ? '#E24B4A' : fdp > 0.35 ? '#EF9F27' : accent;
  const bviColor = bvi >= 70 ? accent : bvi >= 50 ? '#EF9F27' : '#E24B4A';
  return (
    <div onClick={onClick} style={{
      display: 'grid', gridTemplateColumns: '2fr 1.3fr 1fr 1.2fr 1.3fr 0.9fr 1fr 80px',
      padding: dense ? '10px 20px' : '14px 20px', alignItems: 'center',
      borderBottom: '0.5px solid rgba(255,255,255,0.04)', cursor: 'pointer',
      transition: 'background .12s',
    }}
    onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
      <div>
        <div style={{ fontSize: 13, color: '#fff', fontWeight: 500 }}>{b.name}</div>
        <div style={{ fontSize: 11, color: '#6a6a7a', marginTop: 2 }}>{b.city}</div>
      </div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, color: '#8A8A99', letterSpacing: '0.02em' }}>{b.gstin}</div>
      <div style={{ fontSize: 12.5, color: '#c0c0cc' }}>{b.sector}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <MiniArc value={bvi} color={bviColor} size={28} />
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: '#fff', fontWeight: 500 }}>{bvi || '—'}</span>
      </div>
      <div><TrajectoryBadge kind={traj} size="sm" animate={false} /></div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: fdpColor, fontWeight: 500 }}>{fdp.toFixed(2)}</div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#6a6a7a' }}>Apr 14</div>
      <div style={{ textAlign: 'right' }}>
        <button style={{
          padding: '5px 12px', borderRadius: 6, background: 'transparent',
          border: '0.5px solid rgba(255,255,255,0.14)', color: '#c0c0cc',
          fontSize: 11, cursor: 'pointer', fontFamily: 'var(--font-sans)',
        }}>View →</button>
      </div>
    </div>
  );
}

function MiniArc({ value, color, size = 28 }) {
  const r = (size - 4) / 2;
  const C = 2 * Math.PI * r;
  const arc = 0.78;
  const len = C * arc;
  const off = len * (1 - value / 100);
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(130deg)' }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="2.5" strokeDasharray={`${len} ${C}`} strokeLinecap="round" />
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth="2.5" strokeDasharray={`${len} ${C}`} strokeDashoffset={off} strokeLinecap="round" />
    </svg>
  );
}

function BusinessDetail({ biz, onBack, accent, alerts = [], onResolveAlert, onRunScore }) {
  if (!biz) return null;
  const [bizData, setBizData] = React.useState(biz);
  const [history, setHistory] = React.useState([50,50,50,50,50,50,50,50,50,50,50,50]);
  const [scoring, setScoring] = React.useState(false);

  React.useEffect(() => {
    setBizData(biz);
    setHistory([50,50,50,50,50,50,50,50,50,50,50,50]);
    apiGet(`/api/businesses/${biz.id}/history`).then(data => {
      const rows = data?.history;
      if (Array.isArray(rows) && rows.length > 0) {
        setHistory(rows.map(d => d.bvi ?? 50));
      }
    });
  }, [biz.id]);

  async function handleRunScore() {
    setScoring(true);
    const result = onRunScore && await onRunScore(biz.id);
    if (result) setBizData(prev => ({ ...prev, ...result, traj: result.traj || prev.traj }));
    setScoring(false);
  }

  const sub_fd = bizData.sub_fd ?? bizData.sub?.fd ?? 0;
  const sub_rm = bizData.sub_rm ?? bizData.sub?.rm ?? 0;
  const sub_ce = bizData.sub_ce ?? bizData.sub?.ce ?? 0;
  const sub_os = bizData.sub_os ?? bizData.sub?.os ?? 0;
  const sub_mp = bizData.sub_mp ?? bizData.sub?.mp ?? 0;
  const subs = [
    { name: 'Financial Discipline',  value: sub_fd, max: 20 },
    { name: 'Revenue Momentum',      value: sub_rm, max: 25 },
    { name: 'Customer Equity',       value: sub_ce, max: 20 },
    { name: 'Operational Stability', value: sub_os, max: 20 },
    { name: 'Market Position',       value: sub_mp, max: 15 },
  ];
  const fdp = bizData.fdp ?? 0;
  const bvi = bizData.bvi ?? 0;
  const traj = bizData.trajectory || bizData.traj || 'STABLE';
  const isDistress = fdp > 0.7;
  const timeline = alerts.filter(a => a.business_id === bizData.id).slice(0, 6);
  const fdpColor = fdp > 0.6 ? '#E24B4A' : fdp > 0.35 ? '#EF9F27' : accent;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#6a6a7a', marginBottom: 20 }}>
        <span onClick={onBack} style={{ cursor: 'pointer', color: '#a0a0af' }}>← Portfolio</span>
        <span>/</span>
        <span style={{ color: '#fff' }}>{bizData.name}</span>
      </div>

      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: 32, fontWeight: 500, letterSpacing: '-0.02em', marginBottom: 10 }}>{bizData.name}</h1>
          <div style={{ display: 'flex', gap: 20, alignItems: 'center', fontSize: 13, color: '#8A8A99' }}>
            <span style={{ fontFamily: 'var(--font-mono)', letterSpacing: '0.04em' }}>{bizData.gstin}</span>
            <span>·</span>
            <span>{bizData.city}</span>
            <span>·</span>
            <span style={{ padding: '3px 10px', background: 'rgba(255,255,255,0.05)', borderRadius: 999, fontSize: 11 }}>{bizData.sector}</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button style={ghostBtn()}>Export</button>
          <button style={ghostBtn()}>Notify team</button>
          <button
            onClick={handleRunScore}
            disabled={scoring}
            style={{ ...solidBtn(accent), opacity: scoring ? 0.6 : 1, cursor: scoring ? 'not-allowed' : 'pointer' }}
          >{scoring ? 'Scoring…' : 'Run Score'}</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: 18, marginBottom: 18 }}>
        <div style={{ padding: 32, background: '#111118', border: '0.5px solid rgba(255,255,255,0.06)', borderRadius: 14 }}>
          <div style={{ display: 'flex', gap: 36, alignItems: 'center' }}>
            <BVIGauge score={bvi} size={220} stroke={14} accent={accent} distress={isDistress} label="BVI · current" />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {subs.map((s, i) => <SubScoreBar key={s.name} {...s} accent={accent} delay={i * 100} />)}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{
            padding: 24, background: '#111118', border: `0.5px solid ${fdpColor}44`, borderRadius: 14,
            position: 'relative', overflow: 'hidden',
          }}>
            <div style={{ fontSize: 11, color: '#6a6a7a', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Forward Default Probability</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, marginTop: 10 }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 56, color: fdpColor, fontWeight: 500, letterSpacing: '-0.03em', textShadow: `0 0 16px ${fdpColor}55` }}>
                {fdp.toFixed(2)}
              </div>
              <TrajectoryBadge kind={traj} animate={false} />
            </div>
            <div style={{ fontSize: 12, color: '#8A8A99', marginTop: 6 }}>180-day default probability · calibrated weekly</div>
          </div>

          <div style={{ padding: 24, background: '#111118', border: '0.5px solid rgba(255,255,255,0.06)', borderRadius: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
              <div style={{ fontSize: 11, color: '#6a6a7a', textTransform: 'uppercase', letterSpacing: '0.1em' }}>12-week BVI · with events</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: accent }}>
                {history[0]} → {history[history.length-1]}
              </div>
            </div>
            <EventSparkline data={history} events={[]} accent={accent} width={440} height={120} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: 10, color: '#4a4a55', marginTop: 6 }}>
              <span>W-11</span><span>W-8</span><span>W-5</span><span>W-2</span><span>NOW</span>
            </div>
          </div>

          {timeline[0]?.type && <ActionCard type={timeline[0].type} />}
        </div>
      </div>

      <div style={{ padding: 28, background: '#111118', border: '0.5px solid rgba(255,255,255,0.06)', borderRadius: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 20 }}>
          <div style={{ fontSize: 15, fontWeight: 500 }}>Event alert history</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#6a6a7a' }}>LAST 90 DAYS</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
          {timeline.length === 0 && (
            <div style={{ padding: '24px 0', textAlign: 'center', fontSize: 13, color: '#6a6a7a' }}>No active alerts for this business.</div>
          )}
          {timeline.map((a, i) => {
            const at = ALERT_TYPES.find(t => t.key === a.type) || { name: a.type, desc: a.description || '', color: '#6a6a7a' };
            const dateStr = a.created_at ? new Date(a.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
            return (
              <div key={a.id || i} style={{ display: 'flex', gap: 18, padding: '14px 0', borderBottom: i < timeline.length - 1 ? '0.5px solid rgba(255,255,255,0.04)' : 'none' }}>
                <div style={{ width: 90, fontFamily: 'var(--font-mono)', fontSize: 11, color: '#6a6a7a' }}>{dateStr}</div>
                <div style={{ width: 3, background: at.color, borderRadius: 2, flexShrink: 0, boxShadow: `0 0 8px ${at.color}88` }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, color: '#fff', fontWeight: 500, marginBottom: 3 }}>{at.name}</div>
                  <div style={{ fontSize: 12.5, color: '#8A8A99' }}>{a.description || at.desc}</div>
                  {a.action && <div style={{ fontSize: 12, color: at.color, marginTop: 8, fontFamily: 'var(--font-mono)' }}>→ {a.action}</div>}
                </div>
                <button
                  style={ghostBtn()}
                  onClick={() => onResolveAlert && a.id && onResolveAlert(a.id)}
                >Resolve</button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
