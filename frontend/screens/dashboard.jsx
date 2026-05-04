// Institutional Dashboard (Portfolio Overview + Business Detail)

const DASH_API = '';  // same-origin

async function apiGet(path) {
  const token = localStorage.getItem('pragma-token') || 'test-api-key-pragma-2026';
  try {
    const res = await fetch(`${DASH_API}${path}`, { headers: { 'X-API-Key': token } });
    if (!res.ok) return null;
    return await res.json();
  } catch { return null; }
}

async function apiPost(path, body) {
  const token = localStorage.getItem('pragma-token') || 'test-api-key-pragma-2026';
  try {
    const res = await fetch(`${DASH_API}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-API-Key': token },
      body: JSON.stringify(body),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch { return null; }
}

async function apiPatch(path) {
  const token = localStorage.getItem('pragma-token') || 'test-api-key-pragma-2026';
  try {
    const res = await fetch(`${DASH_API}${path}`, {
      method: 'PATCH',
      headers: { 'X-API-Key': token },
    });
    return res.ok;
  } catch { return false; }
}

// EventSparkline — sparkline with event pins (used in dashboard detail)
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
window.EventSparkline = EventSparkline;

function Dashboard({ go, currentBiz, setCurrentBiz }) {
  const [loading, setLoading] = React.useState(true);
  const [view, setView] = React.useState('portfolio'); // 'portfolio' | 'detail'
  const [nav, setNav] = React.useState('portfolio');
  const { accent, density } = React.useContext(ThemeCtx);
  const [demoMode, setDemoMode] = React.useState(false);

  // API-fetched data (falls back to mock if API unavailable)
  const [apiBusinesses, setApiBusinesses] = React.useState(BUSINESSES);
  const [apiAlerts, setApiAlerts] = React.useState(RECENT_ALERTS);
  const [apiShifts, setApiShifts] = React.useState(TRAJECTORY_SHIFTS);

  React.useEffect(() => {
    async function loadAll() {
      const [biz, alerts, shifts, cfg] = await Promise.all([
        apiGet('/api/businesses'),
        apiGet('/api/alerts?unresolved_only=true'),
        apiGet('/api/businesses/trajectory-changes'),
        apiGet('/api/config'),
      ]);
      if (biz   && Array.isArray(biz))    setApiBusinesses(biz);
      if (alerts && Array.isArray(alerts)) setApiAlerts(alerts);
      if (shifts && Array.isArray(shifts)) setApiShifts(shifts);
      if (cfg   && cfg.demo_mode !== undefined) setDemoMode(cfg.demo_mode);
      setLoading(false);
    }
    const t = setTimeout(loadAll, 200); // slight delay so loading screen shows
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
        <DashTopbar accent={accent} demoMode={demoMode} />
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
                demoMode={demoMode}
              />}
        </div>
      </div>
    </div>
  );
}

function DashSidebar({ nav, setNav, go, accent }) {
  const items = [
    { k: 'overview', label: 'Overview', icon: 'M4 14h6v6H4zM14 14h6v6h-6zM4 4h6v6H4zM14 4h6v6h-6z' },
    { k: 'portfolio', label: 'Portfolio', icon: 'M3 12h18M3 6h18M3 18h12' },
    { k: 'alerts', label: 'Alerts', icon: 'M12 3a6 6 0 016 6v4l1.5 3h-15L6 13V9a6 6 0 016-6zM9 19a3 3 0 006 0' },
    { k: 'businesses', label: 'Businesses', icon: 'M3 20V10l6-4 6 4v10M9 14h6' },
    { k: 'reports', label: 'Reports', icon: 'M5 3h9l5 5v13H5zM14 3v5h5M8 13h8M8 17h6' },
    { k: 'settings', label: 'Settings', icon: 'M12 9a3 3 0 100 6 3 3 0 000-6zM19 12a7 7 0 00-.1-1.2l2-1.5-2-3.4-2.3.9a7 7 0 00-2-1.2L14 3h-4l-.6 2.6a7 7 0 00-2 1.2L5.1 6 3 9.3l2 1.5a7 7 0 000 2.4l-2 1.5L5.1 18l2.3-.9a7 7 0 002 1.2L10 21h4l.6-2.6a7 7 0 002-1.2l2.3.9 2.1-3.3-2-1.5c.1-.4.1-.8.1-1.2z' },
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

function DashTopbar({ accent, demoMode }) {
  const [demoTooltip, setDemoTooltip] = React.useState(false);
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

      {/* Demo Mode indicator */}
      {demoMode && (
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setDemoTooltip(v => !v)}
            style={{
              padding: '5px 12px', borderRadius: 6, cursor: 'pointer',
              background: 'rgba(239,159,39,0.12)', border: '0.5px solid rgba(239,159,39,0.4)',
              color: '#EF9F27', fontSize: 12, fontFamily: 'var(--font-mono)',
              display: 'flex', alignItems: 'center', gap: 6,
            }}
          >
            <span style={{ fontSize: 8 }}>●</span> Demo Mode
          </button>
          {demoTooltip && (
            <div style={{
              position: 'absolute', top: 42, right: 0, width: 280,
              padding: 14, borderRadius: 10,
              background: '#111118', border: '0.5px solid rgba(239,159,39,0.3)',
              fontSize: 12, color: '#c0c0cc', lineHeight: 1.6, zIndex: 100,
            }}>
              Running on simulated data. Switch to live mode by setting{' '}
              <span style={{ fontFamily: 'var(--font-mono)', color: '#EF9F27' }}>DEMO_MODE=false</span>
              {' '}in environment.
            </div>
          )}
        </div>
      )}

      <button style={{
        width: 34, height: 34, borderRadius: 8, background: '#111118',
        border: '0.5px solid rgba(255,255,255,0.06)', color: '#a0a0af', cursor: 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative',
      }}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 3a6 6 0 016 6v4l1.5 3h-15L6 13V9a6 6 0 016-6z"/><path d="M9 19a3 3 0 006 0"/></svg>
        <span style={{ position: 'absolute', top: 7, right: 8, width: 6, height: 6, borderRadius: '50%', background: '#E24B4A', boxShadow: `0 0 6px #E24B4A` }} />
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
        }}>AM</div>
        <div style={{ fontSize: 12, color: '#c0c0cc' }}>Aditi M. · <span style={{ color: '#6a6a7a' }}>HDFC</span></div>
      </div>
    </header>
  );
}

function PortfolioView({ loading, openBiz, accent, density, businesses = BUSINESSES, alerts = RECENT_ALERTS, trajectoryShifts = TRAJECTORY_SHIFTS, onResolveAlert, onRunScore }) {
  const metrics = [
    { label: 'Monitored businesses', v: '24,816', d: '+312 this week', pos: true },
    { label: 'Avg BVI (portfolio)', v: '61.4', d: '+0.8 vs last week', pos: true, mono: true },
    { label: 'High-risk (FDP > 0.6)', v: '1,402', d: '+46 flagged today', pos: false, mono: true },
    { label: 'Active alerts today', v: '87', d: '23 critical · 64 warning', pos: false, mono: true },
  ];

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
        <div>
          <div style={{ fontSize: 11, color: '#6a6a7a', fontFamily: 'var(--font-mono)', letterSpacing: '0.15em', marginBottom: 6 }}>PORTFOLIO · MSME · TIER-1</div>
          <h1 style={{ fontSize: 28, fontWeight: 500, letterSpacing: '-0.02em' }}>
            <ScrambleText text="Good morning, Aditi." speed={30} />
          </h1>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button style={ghostBtn()}>Export CSV</button>
          <button style={solidBtn(accent)}>+ New cohort</button>
        </div>
      </div>
      <p style={{ fontSize: 13.5, color: '#8A8A99', marginBottom: 28 }}>
        <ScrambleText text="46 businesses changed trajectory since Sunday." speed={28} delay={600} />
      </p>

      {/* trajectory shifts strip */}
      <div style={{
        display: 'flex', gap: 10, marginBottom: 22, padding: '14px 18px',
        background: '#0E0E14', border: '0.5px solid rgba(255,255,255,0.06)', borderRadius: 12,
        alignItems: 'center', overflow: 'hidden',
      }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#6a6a7a', letterSpacing: '0.15em', flexShrink: 0 }}>
          ⟶ TRAJECTORY SHIFTS · THIS WEEK
        </div>
        <div style={{ display: 'flex', gap: 10, overflow: 'auto', flex: 1 }}>
          {trajectoryShifts.map((s, i) => {
            const biz = businesses.find(b => b.id === s.biz);
            if (!biz) return null;
            return (
              <div key={i} onClick={() => openBiz(biz)} style={{
                display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px',
                background: 'rgba(255,255,255,0.02)', borderRadius: 8, cursor: 'pointer',
                border: '0.5px solid rgba(255,255,255,0.04)', flexShrink: 0,
              }}>
                <span style={{ fontSize: 11, color: '#c0c0cc', maxWidth: 110, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{biz.name}</span>
                <TrajectoryBadge kind={s.from} size="sm" animate={false} />
                <span style={{ color: '#4a4a55', fontSize: 10 }}>→</span>
                <TrajectoryBadge kind={s.to} size="sm" animate={false} />
              </div>
            );
          })}
        </div>
      </div>

      {/* metric cards */}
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

      {/* businesses table */}
      <div style={{ background: '#0E0E14', borderRadius: 14, border: '0.5px solid rgba(255,255,255,0.06)', overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', padding: '14px 20px', borderBottom: '0.5px solid rgba(255,255,255,0.06)', gap: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 500 }}>Businesses</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#6a6a7a' }}>10 of 24,816</div>
          <div style={{ flex: 1 }} />
          <FilterChip label="All sectors" accent={accent} />
          <FilterChip label="All trajectories" accent={accent} />
          <FilterChip label="FDP: any" accent={accent} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.3fr 1fr 1.2fr 1.3fr 0.9fr 1fr 80px', padding: '10px 20px', fontSize: 10.5, color: '#6a6a7a', textTransform: 'uppercase', letterSpacing: '0.1em', borderBottom: '0.5px solid rgba(255,255,255,0.04)' }}>
          <div>Business</div>
          <div>GSTIN</div>
          <div>Sector</div>
          <div>BVI</div>
          <div>Trajectory</div>
          <div>FDP</div>
          <div>Updated</div>
          <div />
        </div>

        {loading ? (
          <div style={{ padding: '8px 20px' }}>
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} style={{ padding: '12px 0', borderBottom: '0.5px solid rgba(255,255,255,0.03)' }}>
                <OrganicBlob height={density === 'compact' ? 20 : 28} seed={i} />
              </div>
            ))}
          </div>
        ) : businesses.map((b, i) => (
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
  const fdpColor = b.fdp > 0.6 ? '#E24B4A' : b.fdp > 0.35 ? '#EF9F27' : accent;
  const bviColor = b.bvi >= 70 ? accent : b.bvi >= 50 ? '#EF9F27' : '#E24B4A';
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
        <MiniArc value={b.bvi} color={bviColor} size={28} />
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: '#fff', fontWeight: 500 }}>{b.bvi}</span>
      </div>
      <div><TrajectoryBadge kind={b.traj} size="sm" animate={false} /></div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: fdpColor, fontWeight: 500 }}>{b.fdp.toFixed(2)}</div>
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

function BusinessDetail({ biz, onBack, accent, alerts = RECENT_ALERTS, onResolveAlert, onRunScore, demoMode }) {
  if (!biz) return null;
  const [bizData, setBizData] = React.useState(biz);
  const [history, setHistory] = React.useState(HISTORY[biz.id] || HISTORY.b2 || [50,50,50,50,50,50,50,50,50,50,50,50]);
  const [historyWeeks, setHistoryWeeks] = React.useState(['W1','W2','W3','W4','W5','W6','W7','W8','W9','W10','W11','W12']);
  const [anomalyMarkers, setAnomalyMarkers] = React.useState([]);
  const [scoring, setScoring] = React.useState(false);
  const [insightData, setInsightData] = React.useState(null);

  React.useEffect(() => {
    setBizData(biz);
    setInsightData(null);

    // Fetch simulation insight
    const insightUrl = demoMode
      ? `/api/demo/business/${biz.id}`
      : `/api/business/${biz.id}/latest-score`;

    apiGet(insightUrl).then(data => {
      if (data && data.score) setInsightData(data);
    });

    // Fetch BVI history — prefer simulation history in demo mode
    const histUrl = demoMode
      ? `/api/demo/business/${biz.id}/history`
      : `/api/business/${biz.id}/history?weeks=12`;

    apiGet(histUrl).then(data => {
      if (demoMode && data && data.bvi_history) {
        setHistory(data.bvi_history);
        setHistoryWeeks(data.weeks || historyWeeks);
        setAnomalyMarkers(data.anomaly_markers || []);
      } else if (data && Array.isArray(data) && data.length > 0) {
        setHistory(data.map(d => d.bvi_score));
        setAnomalyMarkers([]);
      } else {
        setHistory(HISTORY[biz.id] || [50,50,50,50,50,50,50,50,50,50,50,50]);
        setAnomalyMarkers([]);
      }
    });
  }, [biz.id]);

  async function handleRunScore() {
    setScoring(true);
    const result = onRunScore && await onRunScore(biz.id);
    if (result) setBizData(prev => ({ ...prev, ...result, traj: result.traj || prev.traj }));
    setScoring(false);
  }

  const subs = [
    { name: 'Financial Discipline',  value: bizData.sub.fd, max: 20 },
    { name: 'Revenue Momentum',      value: bizData.sub.rm, max: 25 },
    { name: 'Customer Equity',       value: bizData.sub.ce, max: 20 },
    { name: 'Operational Stability', value: bizData.sub.os, max: 20 },
    { name: 'Market Position',       value: bizData.sub.mp, max: 15 },
  ];
  const isDistress = bizData.fdp > 0.7;
  const timeline = alerts.filter(a => a.biz === bizData.id).concat(alerts.slice(0, 2)).slice(0, 6);
  const fdpColor = bizData.fdp > 0.6 ? '#E24B4A' : bizData.fdp > 0.35 ? '#EF9F27' : accent;

  return (
    <div>
      {/* breadcrumb */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#6a6a7a', marginBottom: 20 }}>
        <span onClick={onBack} style={{ cursor: 'pointer', color: '#a0a0af' }}>← Portfolio</span>
        <span>/</span>
        <span style={{ color: '#fff' }}>{bizData.name}</span>
      </div>

      {/* header */}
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

      {/* main grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: 18, marginBottom: 18 }}>
        {/* left — BVI gauge + subscores */}
        <div style={{ padding: 32, background: '#111118', border: '0.5px solid rgba(255,255,255,0.06)', borderRadius: 14 }}>
          <div style={{ display: 'flex', gap: 36, alignItems: 'center' }}>
            <BVIGauge score={bizData.bvi} size={220} stroke={14} accent={accent} distress={isDistress} label="BVI · week 16" />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {subs.map((s, i) => <SubScoreBar key={s.name} {...s} accent={accent} delay={i * 100} />)}
            </div>
          </div>
          {/* what changed this week */}
          {WEEK_CHANGES[bizData.id] && (
            <div style={{ marginTop: 24, paddingTop: 20, borderTop: '0.5px solid rgba(255,255,255,0.06)' }}>
              <div style={{ fontSize: 11, color: '#6a6a7a', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 14 }}>What changed this week</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {WEEK_CHANGES[bizData.id].map((c, i) => {
                  const col = c.delta > 0 ? accent : '#E24B4A';
                  return (
                    <div key={i} style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: col, fontWeight: 500, flexShrink: 0, width: 34, padding: '2px 0' }}>
                        {c.delta > 0 ? '+' : ''}{c.delta}
                      </span>
                      <span style={{ fontSize: 13, color: '#c0c0cc', lineHeight: 1.55 }}>{c.text}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
        {/* right — FDP + trajectory + sparkline */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{
            padding: 24, background: '#111118', border: `0.5px solid ${fdpColor}44`, borderRadius: 14,
            position: 'relative', overflow: 'hidden',
          }}>
            <div style={{ fontSize: 11, color: '#6a6a7a', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Forward Default Probability</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, marginTop: 10 }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 56, color: fdpColor, fontWeight: 500, letterSpacing: '-0.03em', textShadow: `0 0 16px ${fdpColor}55` }}>
                {bizData.fdp.toFixed(2)}
              </div>
              <TrajectoryBadge kind={bizData.traj} animate={false} />
            </div>
            <div style={{ fontSize: 12, color: '#8A8A99', marginTop: 6 }}>180-day default probability · calibrated weekly</div>
          </div>

          <div style={{ padding: 24, background: '#111118', border: '0.5px solid rgba(255,255,255,0.06)', borderRadius: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
              <div style={{ fontSize: 11, color: '#6a6a7a', textTransform: 'uppercase', letterSpacing: '0.1em' }}>12-week BVI · with events</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                {anomalyMarkers.length > 0 && (
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#E24B4A', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#E24B4A', display: 'inline-block' }}/>
                    Anomaly detected
                  </span>
                )}
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: accent }}>
                  {history[0]} → {history[history.length-1]}
                </div>
              </div>
            </div>
            <AnomalySparkline data={history} anomalyMarkers={anomalyMarkers} weeks={historyWeeks} accent={accent} width={440} height={120} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: 10, color: '#4a4a55', marginTop: 6 }}>
              <span>{historyWeeks[0]}</span><span>{historyWeeks[3]}</span><span>{historyWeeks[6]}</span><span>{historyWeeks[9]}</span><span>NOW</span>
            </div>
          </div>

          {/* action card for top severity alert */}
          {timeline[0] && <ActionCard type={timeline[0].type} />}
        </div>
      </div>

      {/* alert timeline */}
      <div style={{ padding: 28, background: '#111118', border: '0.5px solid rgba(255,255,255,0.06)', borderRadius: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 20 }}>
          <div style={{ fontSize: 15, fontWeight: 500 }}>Event alert history</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#6a6a7a' }}>LAST 90 DAYS</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
          {timeline.map((a, i) => {
            const at = ALERT_TYPES.find(t => t.key === a.type);
            return (
              <div key={i} style={{ display: 'flex', gap: 18, padding: '14px 0', borderBottom: i < timeline.length - 1 ? '0.5px solid rgba(255,255,255,0.04)' : 'none' }}>
                <div style={{ width: 90, fontFamily: 'var(--font-mono)', fontSize: 11, color: '#6a6a7a' }}>{a.date}</div>
                <div style={{ width: 3, background: at.color, borderRadius: 2, flexShrink: 0, boxShadow: `0 0 8px ${at.color}88` }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, color: '#fff', fontWeight: 500, marginBottom: 3 }}>{at.name}</div>
                  <div style={{ fontSize: 12.5, color: '#8A8A99' }}>{at.desc}</div>
                  <div style={{ fontSize: 12, color: at.color, marginTop: 8, fontFamily: 'var(--font-mono)' }}>→ {a.action}</div>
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

      {/* Intelligence panels — populated from /api/demo/business or /api/insight */}
      {insightData && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18, marginTop: 4 }}>
          <RiskFactorsPanel subScores={insightData.score && insightData.score.sub_scores} accent={accent} />
          <RecommendedActionsPanel actions={insightData.actions} accent={accent} />
          <WhatChangedPanel bvi={insightData.score && insightData.score.bvi} prevBvi={bizData.prevBvi} anomalies={insightData.anomalies} accent={accent} />
          <ConfidencePanel confidence={insightData.confidence} dataSource={insightData.data_source} />
        </div>
      )}
    </div>
  );
}

// ── AnomalySparkline — replaces EventSparkline for demo BVI history ────────

function AnomalySparkline({ data, anomalyMarkers = [], weeks = [], accent, width = 440, height = 120 }) {
  const pad = 14;
  const n = data.length;
  if (n < 2) return null;
  const xs = i => pad + (i / (n - 1)) * (width - pad * 2);
  const ys = v => height - pad - (v / 100) * (height - pad * 2);
  const path = data.map((v, i) => `${i === 0 ? 'M' : 'L'}${xs(i).toFixed(1)},${ys(v).toFixed(1)}`).join(' ');
  const area = path + ` L${xs(n-1)},${height-pad} L${xs(0)},${height-pad} Z`;

  const weekIndexMap = {};
  weeks.forEach((w, i) => { weekIndexMap[w] = i; });

  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height, display: 'block' }}>
      <defs>
        <linearGradient id="asp-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity="0.3"/>
          <stop offset="100%" stopColor={accent} stopOpacity="0"/>
        </linearGradient>
      </defs>
      {[25,50,75].map(g => (
        <line key={g} x1={pad} x2={width-pad} y1={ys(g)} y2={ys(g)}
          stroke="rgba(255,255,255,0.04)" strokeDasharray="2 3"/>
      ))}
      <path d={area} fill="url(#asp-grad)"/>
      <path d={path} fill="none" stroke={accent} strokeWidth="1.8" strokeLinecap="round"
        style={{ filter: `drop-shadow(0 0 6px ${accent}66)` }}/>
      {anomalyMarkers.map((m, i) => {
        const idx = weekIndexMap[m.week];
        if (idx === undefined || idx >= n) return null;
        const x = xs(idx);
        const y = ys(data[idx]);
        return (
          <g key={i}>
            <line x1={x} x2={x} y1={y} y2={pad + 4} stroke="#E24B4A" strokeWidth="1"
              strokeDasharray="2 2" opacity="0.6"/>
            <circle cx={x} cy={y} r="4.5" fill="#111118" stroke="#E24B4A" strokeWidth="1.8"/>
            <circle cx={x} cy={y} r="2" fill="#E24B4A"/>
          </g>
        );
      })}
      <circle cx={xs(n-1)} cy={ys(data[n-1])} r="3" fill={accent}/>
    </svg>
  );
}

// ── Panel 1: Why This Borrower Is Risky ────────────────────────────────────

function RiskFactorsPanel({ subScores, accent }) {
  if (!subScores) return null;

  const SUB_LABELS = {
    financial_discipline: 'Financial Discipline',
    revenue_stability:    'Revenue Stability',
    leverage_stress:      'Leverage Stress',
    behavioral_signals:   'Behavioural Signals',
    external_risk:        'External Risk',
  };

  const risky = Object.entries(subScores).filter(([, v]) => v.score < 60);

  return (
    <div style={{ padding: 24, background: '#111118', border: '0.5px solid rgba(255,255,255,0.06)', borderRadius: 14 }}>
      <div style={{ fontSize: 11, color: '#6a6a7a', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 16 }}>
        Why This Borrower Is Risky
      </div>
      {risky.length === 0 ? (
        <div style={{ fontSize: 13, color: '#1D9E75' }}>No significant risk factors detected</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {risky.map(([key, val]) => {
            const col = val.score < 40 ? '#E24B4A' : '#EF9F27';
            return (
              <div key={key}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: 12.5, color: '#c0c0cc' }}>{SUB_LABELS[key] || key}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: col, fontWeight: 500 }}>
                    {val.score.toFixed(0)}
                  </span>
                </div>
                <div style={{ height: 3, background: 'rgba(255,255,255,0.06)', borderRadius: 2 }}>
                  <div style={{ height: '100%', width: `${val.score}%`, background: col, borderRadius: 2 }}/>
                </div>
                <div style={{ fontSize: 11, color: '#6a6a7a', marginTop: 4 }}>{val.reason}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Panel 2: What Changed This Week ───────────────────────────────────────

function WhatChangedPanel({ bvi, prevBvi, anomalies = [], accent }) {
  let message, color, arrow;

  if (prevBvi == null) {
    message = 'First score recorded this week';
    color = '#8A8A99';
    arrow = '';
  } else {
    const delta = (bvi || 0) - prevBvi;
    if (delta <= -10) {
      message = 'Significant score drop — review required';
      color = '#E24B4A'; arrow = '';
    } else if (delta < 0) {
      message = `Minor score decline (${delta.toFixed(1)} pts)`;
      color = '#EF9F27'; arrow = '↓';
    } else if (delta > 0) {
      message = `Score improving (+${delta.toFixed(1)} pts)`;
      color = '#1D9E75'; arrow = '↑';
    } else {
      message = 'Score unchanged this week';
      color = '#8A8A99'; arrow = '—';
    }
  }

  const topAnomaly = anomalies && anomalies[0];

  return (
    <div style={{ padding: 24, background: '#111118', border: '0.5px solid rgba(255,255,255,0.06)', borderRadius: 14 }}>
      <div style={{ fontSize: 11, color: '#6a6a7a', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 16 }}>
        What Changed This Week
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 10 }}>
        {arrow && <span style={{ fontFamily: 'var(--font-mono)', fontSize: 18, color }}>{arrow}</span>}
        <span style={{ fontSize: 13, color }}>{message}</span>
      </div>
      {topAnomaly && (
        <div style={{ padding: '10px 12px', borderRadius: 8, background: 'rgba(255,255,255,0.03)', border: '0.5px solid rgba(255,255,255,0.06)' }}>
          <div style={{ fontSize: 11, color: '#6a6a7a', marginBottom: 4 }}>Top signal change</div>
          <div style={{ fontSize: 12.5, color: '#c0c0cc' }}>{topAnomaly.reason}</div>
        </div>
      )}
    </div>
  );
}

// ── Panel 3: Recommended Actions ──────────────────────────────────────────

function RecommendedActionsPanel({ actions = [], accent }) {
  const PRIORITY_STYLE = {
    urgent: { bg: 'rgba(226,75,74,0.15)', color: '#E24B4A', border: 'rgba(226,75,74,0.3)' },
    high:   { bg: 'rgba(239,159,39,0.12)', color: '#EF9F27', border: 'rgba(239,159,39,0.3)' },
    medium: { bg: 'rgba(239,159,39,0.06)', color: '#c0c0cc', border: 'rgba(255,255,255,0.08)' },
    low:    { bg: 'rgba(255,255,255,0.03)', color: '#8A8A99', border: 'rgba(255,255,255,0.06)' },
  };
  const OWNER_LABELS = { nbfc: 'NBFC', field_agent: 'Field Agent', msme: 'MSME' };

  const groups = {};
  actions.forEach(a => {
    const owner = a.owner || 'nbfc';
    if (!groups[owner]) groups[owner] = [];
    groups[owner].push(a);
  });

  return (
    <div style={{ padding: 24, background: '#111118', border: '0.5px solid rgba(255,255,255,0.06)', borderRadius: 14 }}>
      <div style={{ fontSize: 11, color: '#6a6a7a', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 16 }}>
        Recommended Actions
      </div>
      {actions.length === 0 ? (
        <div style={{ fontSize: 13, color: '#6a6a7a' }}>No actions required at current risk level</div>
      ) : (
        Object.entries(groups).map(([owner, ownerActions]) => (
          <div key={owner} style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 10, color: '#6a6a7a', fontFamily: 'var(--font-mono)', letterSpacing: '0.12em', marginBottom: 8 }}>
              {OWNER_LABELS[owner] || owner.toUpperCase()}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {ownerActions.map((a, i) => {
                const st = PRIORITY_STYLE[a.priority] || PRIORITY_STYLE.low;
                return (
                  <div key={i} style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '8px 12px', borderRadius: 8,
                    background: st.bg, border: `0.5px solid ${st.border}`,
                  }}>
                    <span style={{
                      fontFamily: 'var(--font-mono)', fontSize: 9, fontWeight: 600,
                      color: st.color, letterSpacing: '0.08em', flexShrink: 0,
                    }}>
                      {a.priority.toUpperCase()}
                    </span>
                    <span style={{ fontSize: 12, color: '#c0c0cc', flex: 1 }}>{a.action}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

// ── Panel 4: Confidence Level ──────────────────────────────────────────────

function ConfidencePanel({ confidence = 0, dataSource }) {
  const pct = Math.round((confidence || 0) * 100);
  const isLow = confidence < 0.5;
  const isSimulated = dataSource === 'simulated';
  const barColor = isLow ? '#EF9F27' : '#1D9E75';

  const [showTooltip, setShowTooltip] = React.useState(false);

  return (
    <div style={{ padding: 24, background: '#111118', border: '0.5px solid rgba(255,255,255,0.06)', borderRadius: 14, position: 'relative' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <div style={{ fontSize: 11, color: '#6a6a7a', textTransform: 'uppercase', letterSpacing: '0.12em' }}>
          Score Confidence
        </div>
        <button
          onMouseEnter={() => setShowTooltip(true)}
          onMouseLeave={() => setShowTooltip(false)}
          style={{
            width: 16, height: 16, borderRadius: '50%', border: '0.5px solid rgba(255,255,255,0.15)',
            background: 'rgba(255,255,255,0.04)', cursor: 'default',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#6a6a7a', fontSize: 10, fontWeight: 600,
          }}
        >?</button>
        {isSimulated && (
          <span style={{
            fontFamily: 'var(--font-mono)', fontSize: 9, color: '#EF9F27',
            padding: '2px 7px', borderRadius: 4,
            background: 'rgba(239,159,39,0.1)', border: '0.5px solid rgba(239,159,39,0.3)',
            letterSpacing: '0.08em',
          }}>DEMO DATA</span>
        )}
      </div>

      {showTooltip && (
        <div style={{
          position: 'absolute', top: 54, left: 24, width: 240, zIndex: 50,
          padding: 12, borderRadius: 8, fontSize: 11.5, color: '#c0c0cc', lineHeight: 1.6,
          background: '#0E0E14', border: '0.5px solid rgba(255,255,255,0.1)',
        }}>
          Based on data completeness. Higher confidence when GST and payment data are available.
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 12 }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 36, color: barColor, fontWeight: 500 }}>{pct}%</span>
      </div>

      <div style={{ height: 4, background: 'rgba(255,255,255,0.06)', borderRadius: 2, marginBottom: 10 }}>
        <div style={{ height: '100%', width: `${pct}%`, background: barColor, borderRadius: 2, transition: 'width 0.4s ease' }}/>
      </div>

      {isLow && (
        <div style={{
          padding: '8px 12px', borderRadius: 8,
          background: 'rgba(239,159,39,0.08)', border: '0.5px solid rgba(239,159,39,0.25)',
          fontSize: 12, color: '#EF9F27',
        }}>
          Low confidence — limited data
        </div>
      )}
    </div>
  );
}

window.Dashboard = Dashboard;
