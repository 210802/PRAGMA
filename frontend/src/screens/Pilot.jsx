import React from 'react';
import Papa from 'papaparse';
import { ThemeCtx } from '../ThemeCtx';
import { apiPost, apiGet, getAuthHeaders } from '../lib/api';
import { ContactForm } from '../components/ContactForm';

const BG     = '#0A0A0F';
const CARD   = '#111118';
const CARD2  = '#0E0E14';
const BORDER = 'rgba(255,255,255,0.07)';

const SECTORS = [
  'manufacturing','retail','services','logistics',
  'agriculture','textiles','construction','hospitality',
];

const STATES = [
  'MH','GJ','KA','TN','DL','AP','TG','HR','UP','WB','RJ','MP',
  'PB','BR','OR','KL','AS','JH','CT','UK','HP','JK','GA',
  'MN','ML','MZ','NL','TR','SK','AR','LA','CH','PY','DN','AN','LD',
];

const PROCESSING_MSGS = [
  'Fetching business signals...',
  'Detecting anomalies in revenue patterns...',
  'Computing risk scores...',
  'Generating recommendations...',
  'Preparing your results...',
];

function emptyRow() {
  return { business_name: '', monthly_revenue: '', sector: '', state: '', gstin: '' };
}

function bviColor(bvi) {
  if (bvi === null || bvi === undefined) return '#6a6a7a';
  if (bvi < 40) return '#E24B4A';
  if (bvi < 60) return '#EF9F27';
  return '#4CAF84';
}

function TrajectoryPill({ traj }) {
  const colors = {
    SCALING: '#4CAF84', GROWING: '#7BC67E', STABLE: '#8A8A99',
    DETERIORATING: '#EF9F27', DISTRESSED: '#E24B4A', UNKNOWN: '#555',
  };
  return (
    <span style={{
      fontSize: 10, fontFamily: 'var(--font-mono)', letterSpacing: '0.1em',
      padding: '3px 7px', borderRadius: 4,
      background: (colors[traj] || '#555') + '22',
      color: colors[traj] || '#555', border: `0.5px solid ${(colors[traj] || '#555')}44`,
    }}>
      {traj}
    </span>
  );
}

function SubScoreBar({ name, score, reason, accent }) {
  const pct = Math.max(0, Math.min(100, score || 0));
  const color = pct < 40 ? '#E24B4A' : pct < 70 ? '#EF9F27' : '#4CAF84';
  const label = name.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{ fontSize: 11, color: '#c0c0cc' }}>{label}</span>
        <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color }}>{pct.toFixed(0)}</span>
      </div>
      <div style={{ height: 4, background: 'rgba(255,255,255,0.06)', borderRadius: 2 }}>
        <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 2, transition: 'width .4s' }} />
      </div>
      <div style={{ fontSize: 10, color: '#6a6a7a', marginTop: 3, lineHeight: 1.4 }}>{reason}</div>
    </div>
  );
}

function StepIndicator({ step, accent }) {
  const steps = ['Upload', 'Analysis', 'Results'];
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginBottom: 32 }}>
      {steps.map((s, i) => {
        const active = i === step;
        const done = i < step;
        return (
          <React.Fragment key={s}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <div style={{
                width: 28, height: 28, borderRadius: '50%', display: 'flex',
                alignItems: 'center', justifyContent: 'center', fontSize: 12,
                fontFamily: 'var(--font-mono)',
                background: done ? accent : active ? `${accent}22` : 'rgba(255,255,255,0.05)',
                border: `1px solid ${done || active ? accent : BORDER}`,
                color: done ? '#fff' : active ? accent : '#6a6a7a',
              }}>
                {done ? '✓' : i + 1}
              </div>
              <div style={{ fontSize: 10, color: active ? '#fff' : '#6a6a7a', whiteSpace: 'nowrap' }}>{s}</div>
            </div>
            {i < steps.length - 1 && (
              <div style={{ flex: 1, height: 1, background: i < step ? accent : BORDER, margin: '0 8px', marginBottom: 16 }} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ── View 1: Upload ──────────────────────────────────────────────────────────

function UploadView({ onAnalyze, accent }) {
  const [tab, setTab] = React.useState('csv');
  const [csvRows, setCsvRows] = React.useState(null);
  const [csvError, setCsvError] = React.useState('');
  const [dragging, setDragging] = React.useState(false);
  const [manualRows, setManualRows] = React.useState([emptyRow()]);
  const fileRef = React.useRef();

  function parseCsv(text) {
    const { data, errors } = Papa.parse(text.trim(), { header: true, skipEmptyLines: true });
    if (!data.length || !Object.keys(data[0]).includes('business_name')) {
      setCsvError("CSV must include a 'business_name' column");
      setCsvRows(null);
      return;
    }
    setCsvError('');
    setCsvRows(data);
  }

  function handleFile(file) {
    const reader = new FileReader();
    reader.onload = e => parseCsv(e.target.result);
    reader.readAsText(file);
  }

  async function loadSample() {
    try {
      const res = await fetch('/sample_pilot_borrowers.csv');
      const text = await res.text();
      parseCsv(text);
    } catch {
      setCsvError('Could not load sample file.');
    }
  }

  function getBorrowers() {
    if (tab === 'csv' && csvRows) {
      return csvRows.map(r => ({
        business_name:   r.business_name || '',
        gstin:           r.gstin || null,
        monthly_revenue: r.monthly_revenue ? parseFloat(r.monthly_revenue) : null,
        sector:          r.sector || null,
        state:           r.state || null,
      })).filter(b => b.business_name.trim());
    }
    return manualRows.map(r => ({
      business_name:   r.business_name,
      gstin:           r.gstin || null,
      monthly_revenue: r.monthly_revenue ? parseFloat(r.monthly_revenue) : null,
      sector:          r.sector || null,
      state:           r.state || null,
    })).filter(b => b.business_name.trim());
  }

  const borrowers = getBorrowers();
  const canAnalyze = borrowers.length > 0 && borrowers.length <= 10;

  return (
    <div>
      <StepIndicator step={0} accent={accent} />
      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        {['csv', 'manual'].map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            padding: '8px 20px', borderRadius: 8, border: 'none', cursor: 'pointer',
            background: tab === t ? accent : 'rgba(255,255,255,0.06)',
            color: '#fff', fontSize: 13, fontFamily: 'var(--font-sans)',
          }}>
            {t === 'csv' ? 'Upload CSV' : 'Enter Manually'}
          </button>
        ))}
      </div>

      {tab === 'csv' ? (
        <div>
          <div
            onDragOver={e => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={e => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
            onClick={() => fileRef.current?.click()}
            style={{
              padding: '40px', border: `1.5px dashed ${dragging ? accent : BORDER}`,
              borderRadius: 12, textAlign: 'center', cursor: 'pointer',
              background: dragging ? `${accent}08` : CARD2,
              transition: 'border-color .15s, background .15s',
            }}
          >
            <div style={{ fontSize: 28, marginBottom: 10 }}>📄</div>
            <div style={{ fontSize: 14, color: '#c0c0cc', marginBottom: 4 }}>Drop CSV here or click to browse</div>
            <div style={{ fontSize: 11, color: '#6a6a7a' }}>business_name, gstin, monthly_revenue, sector, state</div>
            <input ref={fileRef} type="file" accept=".csv" style={{ display: 'none' }}
              onChange={e => e.target.files[0] && handleFile(e.target.files[0])} />
          </div>
          <button onClick={loadSample} style={{
            marginTop: 10, background: 'none', border: 'none', color: accent,
            cursor: 'pointer', fontSize: 12, padding: 0,
          }}>
            Try sample data →
          </button>
          {csvError && <div style={{ marginTop: 10, fontSize: 12, color: '#E24B4A' }}>{csvError}</div>}
          {csvRows && (
            <div style={{ marginTop: 20 }}>
              <div style={{ fontSize: 12, color: accent, marginBottom: 10 }}>
                {csvRows.length} borrower{csvRows.length !== 1 ? 's' : ''} ready for analysis
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                  <thead>
                    <tr>
                      {['Business Name','Revenue','Sector','State','GSTIN'].map(h => (
                        <th key={h} style={{ textAlign: 'left', padding: '6px 10px', color: '#6a6a7a', borderBottom: `0.5px solid ${BORDER}`, fontWeight: 500 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {csvRows.slice(0, 10).map((r, i) => (
                      <tr key={i} style={{ borderBottom: `0.5px solid ${BORDER}` }}>
                        <td style={{ padding: '7px 10px', color: '#c0c0cc' }}>{r.business_name}</td>
                        <td style={{ padding: '7px 10px', color: '#8A8A99', fontFamily: 'var(--font-mono)' }}>
                          {r.monthly_revenue ? `₹${Number(r.monthly_revenue).toLocaleString('en-IN')}` : '—'}
                        </td>
                        <td style={{ padding: '7px 10px', color: '#8A8A99' }}>{r.sector || '—'}</td>
                        <td style={{ padding: '7px 10px', color: '#8A8A99' }}>{r.state || '—'}</td>
                        <td style={{ padding: '7px 10px', color: '#8A8A99', fontFamily: 'var(--font-mono)', fontSize: 11 }}>{r.gstin || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {manualRows.map((row, i) => (
              <ManualRow key={i} row={row} index={i}
                onChange={(field, val) => {
                  setManualRows(prev => prev.map((r, j) => j === i ? { ...r, [field]: val } : r));
                }}
                onRemove={manualRows.length > 1 ? () => setManualRows(prev => prev.filter((_, j) => j !== i)) : null}
                accent={accent}
              />
            ))}
          </div>
          {manualRows.length < 10 && (
            <button onClick={() => setManualRows(prev => [...prev, emptyRow()])} style={{
              marginTop: 12, padding: '10px 18px', background: 'transparent',
              border: `0.5px solid ${BORDER}`, borderRadius: 8, color: '#8A8A99',
              cursor: 'pointer', fontSize: 13, fontFamily: 'var(--font-sans)',
            }}>
              + Add another borrower
            </button>
          )}
        </div>
      )}

      <button
        onClick={() => onAnalyze(borrowers)}
        disabled={!canAnalyze}
        style={{
          marginTop: 28, width: '100%', padding: '14px',
          background: canAnalyze ? accent : 'rgba(255,255,255,0.06)',
          border: 'none', borderRadius: 10, color: '#fff',
          fontSize: 15, fontWeight: 500, cursor: canAnalyze ? 'pointer' : 'not-allowed',
          opacity: canAnalyze ? 1 : 0.5, fontFamily: 'var(--font-sans)',
          boxShadow: canAnalyze ? `0 4px 24px ${accent}44` : 'none',
          transition: 'all .15s',
        }}
      >
        Analyze Borrowers → ({borrowers.length} ready)
      </button>
    </div>
  );
}

function ManualRow({ row, index, onChange, onRemove, accent }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1.5fr auto', gap: 8, padding: '12px', background: CARD, borderRadius: 10, border: `0.5px solid ${BORDER}` }}>
      <input value={row.business_name} onChange={e => onChange('business_name', e.target.value)}
        placeholder="Business name *" style={inputStyle} />
      <input value={row.monthly_revenue} onChange={e => onChange('monthly_revenue', e.target.value)}
        placeholder="Revenue (₹)" type="number" style={inputStyle} />
      <select value={row.sector} onChange={e => onChange('sector', e.target.value)} style={inputStyle}>
        <option value="">Sector</option>
        {SECTORS.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
      <select value={row.state} onChange={e => onChange('state', e.target.value)} style={inputStyle}>
        <option value="">State</option>
        {STATES.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
      <input value={row.gstin} onChange={e => onChange('gstin', e.target.value)}
        placeholder="GSTIN (opt.)" style={inputStyle} />
      {onRemove ? (
        <button onClick={onRemove} style={{ background: 'none', border: 'none', color: '#6a6a7a', cursor: 'pointer', fontSize: 16, padding: '0 4px' }}>✕</button>
      ) : <div />}
    </div>
  );
}

const inputStyle = {
  background: CARD2, border: `0.5px solid ${BORDER}`, borderRadius: 6,
  color: '#fff', fontSize: 12, padding: '8px 10px', fontFamily: 'var(--font-sans)',
  outline: 'none', width: '100%', boxSizing: 'border-box',
};

// ── View 2: Processing ──────────────────────────────────────────────────────

function ProcessingView({ accent }) {
  const [msgIdx, setMsgIdx] = React.useState(0);

  React.useEffect(() => {
    const t = setInterval(() => setMsgIdx(i => (i + 1) % PROCESSING_MSGS.length), 900);
    return () => clearInterval(t);
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: 24 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{
            width: 10, height: 10, borderRadius: '50%', background: accent,
            animation: `pulse-dot 1.2s ${i * 0.2}s ease-in-out infinite`,
          }} />
        ))}
      </div>
      <style>{`@keyframes pulse-dot{0%,100%{opacity:0.3;transform:scale(0.8)}50%{opacity:1;transform:scale(1.2)}}`}</style>
      <div style={{ fontSize: 14, color: '#c0c0cc', transition: 'opacity .3s' }}>
        {PROCESSING_MSGS[msgIdx]}
      </div>
    </div>
  );
}

// ── View 3: Results ─────────────────────────────────────────────────────────

function ResultsView({ data, onNewRun, accent }) {
  const { results, summary, demo_mode, run_at } = data;
  const [expanded, setExpanded] = React.useState({});
  const [explained, setExplained] = React.useState({});

  const validResults = results.filter(r => !r.error);
  const totalCount = results.length;

  function toggleExpand(i) { setExpanded(p => ({ ...p, [i]: !p[i] })); }
  function toggleExplain(i) { setExplained(p => ({ ...p, [i]: !p[i] })); }

  return (
    <div>
      {/* Summary panel */}
      <div style={{ padding: '28px', background: CARD, borderRadius: 14, border: `0.5px solid ${BORDER}`, marginBottom: 28 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20, marginBottom: 24 }}>
          {[
            { v: summary.high_risk_count, l: 'High Risk', color: '#E24B4A' },
            { v: summary.potential_npa_flagged, l: 'NPA Risk', color: '#EF9F27' },
            { v: Math.round(summary.avg_bvi), l: 'Avg BVI', color: accent },
            { v: totalCount, l: 'Analyzed', color: '#8A8A99' },
          ].map(s => (
            <div key={s.l} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 36, fontWeight: 600, color: s.color, fontFamily: 'var(--font-mono)' }}>{s.v}</div>
              <div style={{ fontSize: 11, color: '#6a6a7a', textTransform: 'uppercase', letterSpacing: '0.1em', marginTop: 4 }}>{s.l}</div>
            </div>
          ))}
        </div>

        {/* Comparison block */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
          <div style={{ padding: '14px', background: 'rgba(226,75,74,0.08)', borderRadius: 10, border: '0.5px solid rgba(226,75,74,0.2)' }}>
            <div style={{ fontSize: 11, color: '#E24B4A', fontFamily: 'var(--font-mono)', marginBottom: 6 }}>WITHOUT PRAGMA</div>
            <div style={{ fontSize: 13, color: '#8A8A99' }}>All {totalCount} borrowers appear similar based on standard checks</div>
          </div>
          <div style={{ padding: '14px', background: `${accent}10`, borderRadius: 10, border: `0.5px solid ${accent}33` }}>
            <div style={{ fontSize: 11, color: accent, fontFamily: 'var(--font-mono)', marginBottom: 6 }}>WITH PRAGMA</div>
            <div style={{ fontSize: 13, color: '#c0c0cc' }}>Clear risk separation across {totalCount} borrowers</div>
          </div>
        </div>

        <div style={{ fontSize: 15, fontWeight: 500, textAlign: 'center', color: '#fff', lineHeight: 1.5 }}>
          {summary.key_insight}
        </div>
        {demo_mode && (
          <div style={{ marginTop: 10, textAlign: 'center', fontSize: 11, color: '#6a6a7a', fontFamily: 'var(--font-mono)' }}>
            DEMO MODE · Simulated data
          </div>
        )}
      </div>

      {/* Borrower cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 32 }}>
        {results.map((r, i) => (
          <BorrowerCard key={i} result={r} index={i} accent={accent}
            expanded={!!expanded[i]} explained={!!explained[i]}
            onToggle={() => toggleExpand(i)} onExplain={() => toggleExplain(i)} />
        ))}
      </div>

      {/* Conversion section */}
      <div style={{ paddingTop: 32, borderTop: `0.5px solid ${BORDER}` }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <h3 style={{ fontSize: 20, fontWeight: 500, marginBottom: 6 }}>Ready to monitor your full portfolio?</h3>
          <p style={{ fontSize: 13, color: '#8A8A99' }}>Get real-time risk signals across thousands of borrowers.</p>
        </div>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginBottom: 28 }}>
          <button onClick={onNewRun} style={{
            padding: '12px 28px', background: accent, border: 'none',
            borderRadius: 10, color: '#fff', fontSize: 14, fontWeight: 500,
            cursor: 'pointer', fontFamily: 'var(--font-sans)',
          }}>Monitor Full Portfolio →</button>
          <button onClick={onNewRun} style={{
            padding: '12px 28px', background: 'transparent', color: '#fff',
            border: `1px solid ${BORDER}`, borderRadius: 10,
            fontSize: 14, cursor: 'pointer', fontFamily: 'var(--font-sans)',
          }}>Start Live Pilot →</button>
        </div>
        <div style={{ maxWidth: 560, margin: '0 auto' }}>
          <ContactForm source="pilot" />
        </div>
      </div>
    </div>
  );
}

function BorrowerCard({ result, index, accent, expanded, explained, onToggle, onExplain }) {
  const bvi = result.bvi;
  const color = bviColor(bvi);

  if (result.error) {
    return (
      <div style={{ padding: '18px 20px', background: CARD, borderRadius: 12, border: `0.5px solid ${BORDER}`, opacity: 0.6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 16 }}>⚠</span>
          <span style={{ fontSize: 14, color: '#8A8A99' }}>{result.name} — Insufficient data</span>
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: CARD, borderRadius: 12, border: `0.5px solid ${BORDER}`, overflow: 'hidden' }}>
      {/* Card header */}
      <div style={{ padding: '18px 20px', display: 'flex', alignItems: 'center', gap: 16 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 15, fontWeight: 500, marginBottom: 4 }}>{result.name}</div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <TrajectoryPill traj={result.trajectory} />
            {result.data_source === 'demo' && (
              <span style={{ fontSize: 10, color: '#4a4a55', fontFamily: 'var(--font-mono)' }}>DEMO</span>
            )}
          </div>
        </div>
        <div style={{ textAlign: 'center', minWidth: 70 }}>
          <div style={{ fontSize: 34, fontWeight: 700, color, fontFamily: 'var(--font-mono)', lineHeight: 1 }}>
            {Math.round(bvi)}
          </div>
          <div style={{ fontSize: 10, color: '#6a6a7a', marginTop: 2 }}>BVI</div>
          <div style={{ fontSize: 11, color: '#8A8A99', fontFamily: 'var(--font-mono)' }}>
            {(result.fdp * 100).toFixed(0)}% FDP
          </div>
        </div>
        <div style={{ flex: 1, textAlign: 'right' }}>
          <div style={{ fontSize: 13, fontWeight: 500, color: '#c0c0cc', lineHeight: 1.4 }}>
            {result.recommended_action}
          </div>
        </div>
      </div>

      {/* Expanded risk details (shown by default) */}
      <div style={{ padding: '0 20px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div>
          <div style={{ fontSize: 11, color: '#6a6a7a', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>Risk Flags</div>
          {result.risk_flags.map((f, j) => (
            <div key={j} style={{ fontSize: 12, color: '#c0c0cc', marginBottom: 4, paddingLeft: 10, borderLeft: `2px solid ${color}` }}>
              {f}
            </div>
          ))}
        </div>
        <div style={{ padding: '12px 14px', background: 'rgba(239,159,39,0.08)', borderRadius: 8, border: '0.5px solid rgba(239,159,39,0.2)' }}>
          <div style={{ fontSize: 11, color: '#EF9F27', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>What traditional checks would miss</div>
          {result.missed_signals.map((s, j) => (
            <div key={j} style={{ fontSize: 12, color: '#c0c0cc', marginBottom: 3 }}>• {s}</div>
          ))}
        </div>
      </div>

      {/* Explain score toggle */}
      {result.sub_scores && Object.keys(result.sub_scores).length > 0 && (
        <div>
          <button onClick={onExplain} style={{
            width: '100%', padding: '10px 20px', background: 'rgba(255,255,255,0.03)',
            border: 'none', borderTop: `0.5px solid ${BORDER}`, color: '#8A8A99',
            cursor: 'pointer', fontSize: 12, textAlign: 'left', fontFamily: 'var(--font-sans)',
          }}>
            Explain Score {explained ? '▴' : '▾'}
          </button>
          {explained && (
            <div style={{ padding: '16px 20px', borderTop: `0.5px solid ${BORDER}` }}>
              {Object.entries(result.sub_scores).map(([name, sub]) => (
                <SubScoreBar key={name} name={name} score={sub.score} reason={sub.reason} accent={accent} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── View 4: History ─────────────────────────────────────────────────────────

function HistoryView({ onLoadRun, accent }) {
  const [runs, setRuns] = React.useState(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    apiGet('/api/pilot/history').then(data => {
      setRuns(data?.runs || []);
      setLoading(false);
    });
  }, []);

  if (loading) return <div style={{ color: '#6a6a7a', fontSize: 13 }}>Loading history...</div>;

  if (!runs?.length) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px', color: '#6a6a7a' }}>
        <div style={{ fontSize: 32, marginBottom: 12 }}>📋</div>
        <div style={{ fontSize: 14 }}>No past runs yet</div>
        <div style={{ fontSize: 12, marginTop: 6 }}>Analyze your first batch of borrowers to see results here.</div>
      </div>
    );
  }

  return (
    <div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead>
          <tr>
            {['Date / Time','Borrowers','High Risk','Avg BVI','Mode'].map(h => (
              <th key={h} style={{ textAlign: 'left', padding: '8px 12px', color: '#6a6a7a', borderBottom: `0.5px solid ${BORDER}`, fontWeight: 500 }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {runs.map(r => (
            <tr key={r.run_id} onClick={() => onLoadRun(r.run_id)} style={{ borderBottom: `0.5px solid ${BORDER}`, cursor: 'pointer' }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.03)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
              <td style={{ padding: '10px 12px', color: '#c0c0cc', fontFamily: 'var(--font-mono)', fontSize: 11 }}>
                {new Date(r.run_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
              </td>
              <td style={{ padding: '10px 12px', color: '#c0c0cc' }}>{r.borrower_count}</td>
              <td style={{ padding: '10px 12px', color: r.high_risk_count > 0 ? '#E24B4A' : '#4CAF84' }}>{r.high_risk_count}</td>
              <td style={{ padding: '10px 12px', color: accent, fontFamily: 'var(--font-mono)' }}>{Math.round(r.avg_bvi)}</td>
              <td style={{ padding: '10px 12px' }}>
                <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: r.demo_mode ? '#EF9F27' : '#4CAF84' }}>
                  {r.demo_mode ? 'DEMO' : 'LIVE'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Main Pilot Screen ────────────────────────────────────────────────────────

export function PilotScreen({ go }) {
  const { accent } = React.useContext(ThemeCtx);
  const [view, setView] = React.useState('upload');
  const [results, setResults] = React.useState(null);
  const [apiError, setApiError] = React.useState('');

  async function handleAnalyze(borrowers) {
    setView('processing');
    setApiError('');
    try {
      const data = await apiPost('/api/pilot/analyze', { borrowers });
      if (!data) throw new Error('No response from server');
      setResults(data);
      setView('results');
    } catch (err) {
      setApiError(err.message || 'Analysis failed — please try again.');
      setView('upload');
    }
  }

  async function loadHistoryRun(runId) {
    const data = await apiGet(`/api/pilot/history/${runId}`);
    if (data) { setResults(data); setView('results'); }
  }

  return (
    <div style={{ background: BG, minHeight: '100vh', color: '#fff' }}>
      {/* Header */}
      <div style={{
        padding: '16px 32px', display: 'flex', alignItems: 'center',
        borderBottom: `0.5px solid ${BORDER}`, background: '#08080C',
        position: 'sticky', top: 0, zIndex: 10,
      }}>
        <button onClick={() => go('dashboard')} style={{
          background: 'none', border: 'none', color: '#8A8A99', cursor: 'pointer', fontSize: 18, marginRight: 16,
        }}>←</button>
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: accent, letterSpacing: '0.16em' }}>PRAGMA · PILOT</div>
          <div style={{ fontSize: 18, fontWeight: 500, marginTop: 2 }}>Borrower Risk Analysis</div>
        </div>
        <div style={{ flex: 1 }} />
        <button onClick={() => setView(view === 'history' ? 'upload' : 'history')} style={{
          background: 'none', border: `0.5px solid ${BORDER}`, borderRadius: 8,
          color: '#8A8A99', cursor: 'pointer', fontSize: 12, padding: '7px 14px',
          fontFamily: 'var(--font-sans)',
        }}>
          {view === 'history' ? '← Back to Analysis' : 'View Past Runs →'}
        </button>
      </div>

      <div style={{ maxWidth: 880, margin: '0 auto', padding: '40px 32px 80px' }}>
        {apiError && (
          <div style={{ padding: '12px 16px', background: 'rgba(226,75,74,0.1)', border: '0.5px solid rgba(226,75,74,0.3)', borderRadius: 8, fontSize: 13, color: '#E24B4A', marginBottom: 24 }}>
            {apiError} <button onClick={() => setApiError('')} style={{ background: 'none', border: 'none', color: '#E24B4A', cursor: 'pointer', marginLeft: 8 }}>Dismiss</button>
          </div>
        )}

        {view === 'upload'     && <UploadView onAnalyze={handleAnalyze} accent={accent} />}
        {view === 'processing' && <ProcessingView accent={accent} />}
        {view === 'results'    && results && (
          <ResultsView data={results} onNewRun={() => setView('upload')} accent={accent} />
        )}
        {view === 'history'    && <HistoryView onLoadRun={loadHistoryRun} accent={accent} />}
      </div>
    </div>
  );
}
