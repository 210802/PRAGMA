import React from 'react';
import { ThemeCtx } from '../ThemeCtx';
import { AuthCtx } from '../context/AuthContext';
import { apiPost, apiGet } from '../lib/api';
import { ContactForm } from '../components/ContactForm';

const CARD   = '#111118';
const BORDER = 'rgba(255,255,255,0.08)';
const DIM    = '#8A8A99';
const MONO   = 'var(--font-mono)';

const REQUIRED_COLS = [
  { key: 'business_name', label: 'Business Name', aliases: ['company', 'name', 'firm', 'entity'] },
  { key: 'loan_amount',   label: 'Loan Amount',   aliases: ['amount', 'loan', 'disbursed', 'principal'] },
  { key: 'disbursal_date',label: 'Disbursal Date', aliases: ['date', 'disbursal', 'disbursement_date', 'loan_date'] },
  { key: 'monthly_revenue',label: 'Monthly Revenue',aliases: ['revenue', 'monthly_income', 'turnover', 'income'] },
  { key: 'sector',        label: 'Sector',        aliases: ['industry', 'category', 'business_type'] },
  { key: 'state',         label: 'State',         aliases: ['location', 'region', 'province'] },
];
const OPTIONAL_COLS = [
  { key: 'gstin',     label: 'GSTIN',    aliases: ['gst', 'gstin_number', 'tax_id'] },
  { key: 'defaulted', label: 'Defaulted',aliases: ['default', 'npa', 'outcome', 'bad_loan', 'is_default'] },
];
const ALL_COLS = [...REQUIRED_COLS, ...OPTIONAL_COLS];

const PROCESSING_MESSAGES = [
  'Reconstructing borrower profiles…',
  'Running risk scoring at time of disbursal…',
  'Comparing against recorded outcomes…',
  'Generating portfolio insights…',
];

const FLAG_COLORS = {
  correct_flag:  { bg: 'rgba(34,197,94,0.10)',  border: 'rgba(34,197,94,0.3)',  text: '#22C55E', label: 'Correctly Flagged' },
  missed:        { bg: 'rgba(226,75,74,0.10)',   border: 'rgba(226,75,74,0.3)',  text: '#E24B4A', label: 'Missed' },
  false_positive:{ bg: 'rgba(239,159,39,0.10)',  border: 'rgba(239,159,39,0.3)', text: '#EF9F27', label: 'False Positive' },
};

function fuzzyMatch(header, aliases) {
  const h = header.toLowerCase().replace(/[\s_-]/g, '');
  for (const alias of aliases) {
    if (h === alias.replace(/[\s_-]/g, '')) return true;
  }
  return false;
}

function autoMap(headers) {
  const mapping = {};
  for (const col of ALL_COLS) {
    const candidates = [col.key, ...col.aliases];
    const found = headers.find(h => fuzzyMatch(h, candidates));
    if (found) mapping[col.key] = found;
  }
  return mapping;
}

function parseCsvText(text) {
  const lines = text.trim().split('\n');
  if (lines.length < 2) return { headers: [], rows: [] };
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  const rows = lines.slice(1).map(line => {
    const vals = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
    const obj = {};
    headers.forEach((h, i) => { obj[h] = vals[i] ?? ''; });
    return obj;
  }).filter(r => Object.values(r).some(v => v));
  return { headers, rows };
}

export function BacktestScreen({ go }) {
  const { user } = React.useContext(AuthCtx);
  const { accent } = React.useContext(ThemeCtx);

  const MANAGER_ROLES = ['owner', 'nbfc_manager'];
  if (user && !MANAGER_ROLES.includes(user.role)) {
    return (
      <div style={{
        minHeight: '100vh', background: '#0A0A0F', display: 'flex',
        alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-sans)',
      }}>
        <div style={{
          textAlign: 'center', padding: 48, maxWidth: 420,
          background: CARD, borderRadius: 16, border: `0.5px solid ${BORDER}`,
        }}>
          <div style={{ fontSize: 36, marginBottom: 16 }}>⛔</div>
          <div style={{ fontSize: 18, fontWeight: 500, color: '#fff', marginBottom: 10 }}>Access Restricted</div>
          <div style={{ fontSize: 13, color: DIM, lineHeight: 1.6 }}>
            Historical Backtest is available to NBFC Managers and above. Contact your administrator to upgrade your access level.
          </div>
          <button
            onClick={() => go('dashboard')}
            style={{
              marginTop: 24, padding: '11px 28px', background: accent,
              border: 'none', borderRadius: 10, color: '#fff',
              fontSize: 13, fontWeight: 500, cursor: 'pointer',
              fontFamily: 'var(--font-sans)',
            }}
          >Back to Dashboard</button>
        </div>
      </div>
    );
  }

  const [view, setView]       = React.useState('upload');
  const [csvData, setCsvData] = React.useState(null);
  const [mapping, setMapping] = React.useState({});
  const [results, setResults] = React.useState(null);
  const [error, setError]     = React.useState('');

  function handleParsed(headers, rows) {
    setCsvData({ headers, rows });
    setMapping(autoMap(headers));
    setError('');
  }

  async function runAnalysis() {
    const missing = REQUIRED_COLS.filter(c => !mapping[c.key]);
    if (missing.length) {
      setError(`Map required columns: ${missing.map(c => c.label).join(', ')}`);
      return;
    }
    setError('');
    setView('processing');

    const loans = csvData.rows.map(row => {
      const obj = {};
      for (const [key, col] of Object.entries(mapping)) {
        obj[key] = col ? row[col] ?? null : null;
      }
      return obj;
    });

    try {
      const res = await apiPost('/api/backtest/analyze', { loans });
      if (res) {
        setResults(res);
        setView('results');
      } else {
        setError('Analysis failed — please try again.');
        setView('upload');
      }
    } catch {
      setError('Network error — please try again.');
      setView('upload');
    }
  }

  return (
    <div style={{
      minHeight: '100vh', background: '#0A0A0F', color: '#fff',
      fontFamily: 'var(--font-sans)', paddingBottom: 80,
    }}>
      <div style={{ maxWidth: 1060, margin: '0 auto', padding: '48px 24px 0' }}>
        <div style={{ marginBottom: 36 }}>
          <div style={{ fontSize: 11, color: DIM, fontFamily: MONO, letterSpacing: '0.15em', marginBottom: 10 }}>
            PRAGMA · HISTORICAL BACKTEST
          </div>
          <h1 style={{ fontSize: 30, fontWeight: 500, letterSpacing: '-0.02em', margin: 0 }}>
            Would our model have caught them?
          </h1>
          <p style={{ fontSize: 14, color: DIM, marginTop: 8 }}>
            Upload your loan book, map columns, and see how PRAGMA scores each borrower at the time of disbursal — compared against recorded outcomes.
          </p>
        </div>

        {view !== 'history' && (
          <StepIndicator current={view} accent={accent} />
        )}

        {view === 'upload' && (
          <UploadView
            accent={accent}
            csvData={csvData}
            mapping={mapping}
            error={error}
            onParsed={handleParsed}
            onMappingChange={setMapping}
            onSubmit={runAnalysis}
            onHistory={() => setView('history')}
          />
        )}
        {view === 'processing' && <ProcessingView accent={accent} />}
        {view === 'results'    && (
          <ResultsView
            accent={accent}
            results={results}
            onReset={() => { setCsvData(null); setMapping({}); setResults(null); setView('upload'); }}
            onHistory={() => setView('history')}
          />
        )}
        {view === 'history'    && (
          <HistoryView accent={accent} onBack={() => setView('upload')} />
        )}
      </div>
    </div>
  );
}

// ── Step indicator ────────────────────────────────────────────────────────────
function StepIndicator({ current, accent }) {
  const steps = [
    { k: 'upload',     label: 'Upload & Map' },
    { k: 'processing', label: 'Scoring'       },
    { k: 'results',    label: 'Results'       },
  ];
  const idx = steps.findIndex(s => s.k === current);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginBottom: 32 }}>
      {steps.map((s, i) => {
        const done   = i < idx;
        const active = i === idx;
        return (
          <React.Fragment key={s.k}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{
                width: 24, height: 24, borderRadius: '50%', border: `1.5px solid ${active || done ? accent : BORDER}`,
                background: done ? accent : active ? `${accent}22` : 'transparent',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 11, fontFamily: MONO, color: active || done ? (done ? '#000' : accent) : DIM,
                fontWeight: 600,
              }}>
                {done ? '✓' : i + 1}
              </div>
              <span style={{ fontSize: 12, color: active ? '#fff' : done ? DIM : '#4a4a55', fontWeight: active ? 500 : 400 }}>
                {s.label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div style={{ flex: 1, height: 1, background: i < idx ? `${accent}55` : BORDER, margin: '0 12px' }} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ── Upload view ───────────────────────────────────────────────────────────────
function UploadView({ accent, csvData, mapping, error, onParsed, onMappingChange, onSubmit, onHistory }) {
  const [dragging, setDragging] = React.useState(false);
  const fileRef = React.useRef();

  function handleFile(file) {
    if (!file || !file.name.endsWith('.csv')) return;
    const reader = new FileReader();
    reader.onload = e => {
      const { headers, rows } = parseCsvText(e.target.result);
      onParsed(headers, rows);
    };
    reader.readAsText(file);
  }

  async function loadSample() {
    const res = await fetch('/sample_loan_book.csv');
    const text = await res.text();
    const { headers, rows } = parseCsvText(text);
    onParsed(headers, rows);
  }

  const outcomesCount = csvData
    ? csvData.rows.filter(r => {
        const col = mapping['defaulted'];
        if (!col) return false;
        const v = (r[col] ?? '').toString().trim();
        return v === '0' || v === '1' || v.toLowerCase() === 'true' || v.toLowerCase() === 'false';
      }).length
    : 0;

  const allMapped = REQUIRED_COLS.every(c => mapping[c.key]);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 24 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

        {/* Drop zone */}
        <div
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={e => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]); }}
          onClick={() => fileRef.current?.click()}
          style={{
            border: `1.5px dashed ${dragging ? accent : csvData ? `${accent}88` : BORDER}`,
            borderRadius: 14, padding: '36px 24px', textAlign: 'center',
            background: dragging ? `${accent}08` : csvData ? `${accent}05` : 'transparent',
            cursor: 'pointer', transition: 'border-color .15s, background .15s',
          }}
        >
          <input ref={fileRef} type="file" accept=".csv" style={{ display: 'none' }} onChange={e => handleFile(e.target.files[0])} />
          {csvData ? (
            <>
              <div style={{ fontSize: 28, marginBottom: 8 }}>✓</div>
              <div style={{ fontSize: 14, fontWeight: 500, color: '#fff' }}>
                {csvData.rows.length} loans loaded
              </div>
              <div style={{ fontSize: 12, color: DIM, marginTop: 4 }}>
                {outcomesCount > 0
                  ? `${outcomesCount} rows have outcome data — comparison mode enabled`
                  : 'No outcome column detected — scoring-only mode'}
              </div>
              <div style={{ fontSize: 11, color: accent, marginTop: 10, cursor: 'pointer' }}>
                Click to replace file
              </div>
            </>
          ) : (
            <>
              <div style={{ fontSize: 36, marginBottom: 12 }}>↑</div>
              <div style={{ fontSize: 15, fontWeight: 500, color: '#fff', marginBottom: 6 }}>Drop your loan book CSV</div>
              <div style={{ fontSize: 12, color: DIM }}>or click to browse</div>
              <button
                onClick={e => { e.stopPropagation(); loadSample(); }}
                style={{
                  marginTop: 16, padding: '7px 16px', background: 'transparent',
                  border: `0.5px solid ${BORDER}`, borderRadius: 8, color: DIM,
                  fontSize: 12, cursor: 'pointer', fontFamily: 'var(--font-sans)',
                }}
              >Try sample loan book</button>
            </>
          )}
        </div>

        {/* Column mapping */}
        {csvData && (
          <div style={{ background: CARD, borderRadius: 14, border: `0.5px solid ${BORDER}`, padding: 24 }}>
            <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 4 }}>Column Mapping</div>
            <div style={{ fontSize: 12, color: DIM, marginBottom: 18 }}>
              Map your CSV columns to the required fields. Fuzzy-matched where possible.
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {REQUIRED_COLS.map(col => (
                <MappingRow
                  key={col.key}
                  col={col}
                  headers={csvData.headers}
                  value={mapping[col.key] ?? ''}
                  required
                  accent={accent}
                  onChange={v => onMappingChange(prev => ({ ...prev, [col.key]: v }))}
                />
              ))}
              {OPTIONAL_COLS.map(col => (
                <MappingRow
                  key={col.key}
                  col={col}
                  headers={csvData.headers}
                  value={mapping[col.key] ?? ''}
                  accent={accent}
                  onChange={v => onMappingChange(prev => ({ ...prev, [col.key]: v }))}
                />
              ))}
            </div>
          </div>
        )}

        {error && (
          <div style={{ fontSize: 12, color: '#E24B4A', padding: '10px 14px', background: 'rgba(226,75,74,0.08)', borderRadius: 8, border: '0.5px solid rgba(226,75,74,0.3)' }}>
            {error}
          </div>
        )}

        <button
          onClick={onSubmit}
          disabled={!csvData || !allMapped}
          style={{
            padding: '14px', borderRadius: 10, border: 'none', fontFamily: 'var(--font-sans)',
            background: csvData && allMapped ? accent : 'rgba(255,255,255,0.06)',
            color: '#fff', fontSize: 14, fontWeight: 500,
            cursor: csvData && allMapped ? 'pointer' : 'not-allowed',
            opacity: csvData && allMapped ? 1 : 0.5,
            transition: 'background .15s, opacity .15s',
          }}
        >
          Run Backtest Analysis →
        </button>
      </div>

      {/* Sidebar */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ background: CARD, borderRadius: 12, border: `0.5px solid ${BORDER}`, padding: 20 }}>
          <div style={{ fontSize: 11, color: DIM, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 14 }}>Required columns</div>
          {REQUIRED_COLS.map(c => (
            <div key={c.key} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <div style={{
                width: 6, height: 6, borderRadius: '50%',
                background: mapping[c.key] ? '#22C55E' : '#4a4a55',
                flexShrink: 0,
              }} />
              <div style={{ fontSize: 12, color: mapping[c.key] ? '#fff' : DIM }}>{c.label}</div>
            </div>
          ))}
          <div style={{ fontSize: 11, color: DIM, textTransform: 'uppercase', letterSpacing: '0.1em', margin: '16px 0 10px' }}>Optional</div>
          {OPTIONAL_COLS.map(c => (
            <div key={c.key} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <div style={{
                width: 6, height: 6, borderRadius: '50%',
                background: mapping[c.key] ? accent : '#4a4a55',
                flexShrink: 0,
              }} />
              <div style={{ fontSize: 12, color: mapping[c.key] ? '#fff' : DIM }}>{c.label}</div>
            </div>
          ))}
        </div>

        <div style={{ background: CARD, borderRadius: 12, border: `0.5px solid ${BORDER}`, padding: 20 }}>
          <div style={{ fontSize: 11, color: DIM, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 12 }}>Comparison mode</div>
          <div style={{ fontSize: 12, color: DIM, lineHeight: 1.6 }}>
            Include a <span style={{ fontFamily: MONO, color: '#c0c0cc' }}>defaulted</span> column (0/1) to enable outcome comparison. PRAGMA will flag which defaults it would have caught at disbursal time.
          </div>
        </div>

        <button
          onClick={onHistory}
          style={{
            padding: '11px', background: 'transparent', border: `0.5px solid ${BORDER}`,
            borderRadius: 10, color: DIM, fontSize: 12, cursor: 'pointer',
            fontFamily: 'var(--font-sans)',
          }}
        >View past runs →</button>
      </div>
    </div>
  );
}

function MappingRow({ col, headers, value, required, accent, onChange }) {
  const mapped = !!value;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <label style={{ fontSize: 11, color: mapped ? '#fff' : DIM, display: 'flex', alignItems: 'center', gap: 6 }}>
        {col.label}
        {required && <span style={{ color: mapped ? '#22C55E' : '#E24B4A', fontSize: 10 }}>*</span>}
      </label>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        style={{
          padding: '9px 12px', background: '#0A0A0F',
          border: `0.5px solid ${mapped ? `${accent}66` : BORDER}`, borderRadius: 8,
          color: mapped ? '#fff' : DIM, fontSize: 12, outline: 'none',
          fontFamily: 'var(--font-sans)', cursor: 'pointer',
        }}
      >
        <option value="">— not mapped —</option>
        {headers.map(h => (
          <option key={h} value={h}>{h}</option>
        ))}
      </select>
    </div>
  );
}

// ── Processing view ───────────────────────────────────────────────────────────
function ProcessingView({ accent }) {
  const [msgIdx, setMsgIdx] = React.useState(0);
  React.useEffect(() => {
    const t = setInterval(() => setMsgIdx(i => (i + 1) % PROCESSING_MESSAGES.length), 1100);
    return () => clearInterval(t);
  }, []);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 340, gap: 28 }}>
      <div style={{ display: 'flex', gap: 6 }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{
            width: 8, height: 8, borderRadius: '50%', background: accent,
            animation: `pulse 1.2s ${i * 0.2}s ease-in-out infinite`,
            boxShadow: `0 0 10px ${accent}`,
          }} />
        ))}
      </div>
      <style>{`@keyframes pulse{0%,100%{opacity:.3;transform:scale(.8)}50%{opacity:1;transform:scale(1)}}`}</style>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 16, fontWeight: 500, color: '#fff', marginBottom: 8, transition: 'opacity .3s' }}>
          {PROCESSING_MESSAGES[msgIdx]}
        </div>
        <div style={{ fontSize: 12, color: DIM }}>Scoring at time of disbursal — this may take a moment</div>
      </div>
    </div>
  );
}

// ── Results view ──────────────────────────────────────────────────────────────
function ResultsView({ accent, results, onReset, onHistory }) {
  const [sortKey, setSortKey]   = React.useState('fdp');
  const [sortDir, setSortDir]   = React.useState('desc');
  const [expanded, setExpanded] = React.useState(null);

  if (!results) return null;

  const { summary = {}, results: rows = [], key_insight, disclaimer, has_outcomes } = results;

  const sorted = [...rows].sort((a, b) => {
    const av = a[sortKey] ?? 0;
    const bv = b[sortKey] ?? 0;
    return sortDir === 'desc' ? bv - av : av - bv;
  });

  function toggleSort(k) {
    if (sortKey === k) setSortDir(d => d === 'desc' ? 'asc' : 'desc');
    else { setSortKey(k); setSortDir('desc'); }
  }

  const correctFlagRows = sorted.filter(r => r.flag === 'correct_flag');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>

      {/* Summary strip */}
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${has_outcomes ? 5 : 3}, 1fr)`, gap: 14 }}>
        <StatCard label="Total Loans"   value={summary.total ?? rows.length} accent={accent} />
        <StatCard label="High Risk"     value={summary.high_risk ?? '—'}     accent={accent} color="#E24B4A" />
        <StatCard label="Medium Risk"   value={summary.medium_risk ?? '—'}   accent={accent} color="#EF9F27" />
        {has_outcomes && <StatCard label="Correctly Caught" value={summary.true_positives ?? summary.correct_flag ?? '—'} accent={accent} color="#22C55E" />}
        {has_outcomes && <StatCard label="Missed"            value={summary.missed ?? '—'}    accent={accent} color="#E24B4A" />}
      </div>

      {/* Key insight */}
      {key_insight && (
        <div style={{
          padding: '20px 24px', background: `${accent}10`,
          border: `0.5px solid ${accent}44`, borderRadius: 12,
        }}>
          <div style={{ fontSize: 10, color: accent, fontFamily: MONO, letterSpacing: '0.15em', marginBottom: 8 }}>KEY INSIGHT</div>
          <div style={{ fontSize: 15, color: '#fff', lineHeight: 1.6 }}>{key_insight}</div>
        </div>
      )}

      {/* Disclaimer */}
      {disclaimer && (
        <div style={{ fontSize: 12, color: DIM, fontStyle: 'italic', lineHeight: 1.6, padding: '0 4px' }}>
          {disclaimer}
        </div>
      )}

      {/* Sortable table */}
      <div style={{ background: CARD, borderRadius: 14, border: `0.5px solid ${BORDER}`, overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', padding: '14px 20px', borderBottom: `0.5px solid ${BORDER}`, gap: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 500 }}>Loan-level Results</div>
          <div style={{ fontFamily: MONO, fontSize: 11, color: DIM }}>{rows.length} loans</div>
          <div style={{ flex: 1 }} />
          {has_outcomes && (
            <div style={{ display: 'flex', gap: 10 }}>
              {Object.entries(FLAG_COLORS).map(([k, c]) => (
                <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: c.text }}>
                  <div style={{ width: 8, height: 8, borderRadius: 2, background: c.text }} />
                  {c.label}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Header row */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '2fr 1fr 1fr 1.2fr 1fr 1fr',
          padding: '10px 20px', fontSize: 10.5, color: DIM,
          textTransform: 'uppercase', letterSpacing: '0.1em',
          borderBottom: `0.5px solid rgba(255,255,255,0.04)`,
        }}>
          <div>Business</div>
          <SortHeader k="bvi"          label="BVI"         current={sortKey} dir={sortDir} onSort={toggleSort} />
          <SortHeader k="fdp"          label="FDP"         current={sortKey} dir={sortDir} onSort={toggleSort} />
          <SortHeader k="loan_amount"  label="Loan Amt"    current={sortKey} dir={sortDir} onSort={toggleSort} />
          <div>Trajectory</div>
          {has_outcomes ? <div>Flag</div> : <div>Risk</div>}
        </div>

        {sorted.map((r, i) => (
          <LoanRow
            key={i}
            row={r}
            accent={accent}
            hasOutcomes={has_outcomes}
            expanded={expanded === i}
            onToggle={() => setExpanded(expanded === i ? null : i)}
          />
        ))}
      </div>

      {/* Why layer — only correct_flag rows */}
      {has_outcomes && correctFlagRows.length > 0 && (
        <div style={{ background: CARD, borderRadius: 14, border: `0.5px solid rgba(34,197,94,0.2)`, padding: 24 }}>
          <div style={{ fontSize: 13, fontWeight: 500, color: '#22C55E', marginBottom: 4 }}>Why Layer — Correctly Flagged</div>
          <div style={{ fontSize: 12, color: DIM, marginBottom: 20 }}>
            For each borrower that defaulted and was flagged HIGH RISK at disbursal, here is what PRAGMA detected:
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {correctFlagRows.map((r, i) => (
              <WhyBlock key={i} row={r} accent={accent} />
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div style={{ display: 'flex', gap: 12 }}>
        <button onClick={onReset} style={{
          padding: '11px 20px', background: 'transparent', border: `0.5px solid ${BORDER}`,
          borderRadius: 10, color: DIM, fontSize: 13, cursor: 'pointer', fontFamily: 'var(--font-sans)',
        }}>Run another backtest</button>
        <button onClick={onHistory} style={{
          padding: '11px 20px', background: 'transparent', border: `0.5px solid ${BORDER}`,
          borderRadius: 10, color: DIM, fontSize: 13, cursor: 'pointer', fontFamily: 'var(--font-sans)',
        }}>View history</button>
      </div>

      {/* Conversion */}
      <div style={{ background: CARD, borderRadius: 16, border: `0.5px solid ${BORDER}`, padding: 32, marginTop: 8 }}>
        <div style={{ fontSize: 16, fontWeight: 500, marginBottom: 6 }}>Deploy this analysis on live loan applications</div>
        <div style={{ fontSize: 13, color: DIM, marginBottom: 24 }}>
          The Pilot Flow scores prospective borrowers in real time — before disbursal. Request access to the live product.
        </div>
        <ContactForm source="backtest" />
      </div>
    </div>
  );
}

function SortHeader({ k, label, current, dir, onSort }) {
  const active = current === k;
  return (
    <div
      onClick={() => onSort(k)}
      style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, userSelect: 'none', color: active ? '#fff' : 'inherit' }}
    >
      {label}
      <span style={{ opacity: active ? 1 : 0.3 }}>{active && dir === 'desc' ? '↓' : '↑'}</span>
    </div>
  );
}

function StatCard({ label, value, accent, color }) {
  return (
    <div style={{ padding: 20, background: CARD, border: `0.5px solid ${BORDER}`, borderRadius: 12 }}>
      <div style={{ fontSize: 11, color: DIM, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 12 }}>{label}</div>
      <div style={{ fontFamily: MONO, fontSize: 28, fontWeight: 500, color: color || '#fff' }}>{value}</div>
    </div>
  );
}

function LoanRow({ row, accent, hasOutcomes, expanded, onToggle }) {
  const bvi = row.bvi ?? null;
  const fdp = row.fdp ?? null;
  const flag = row.flag;
  const fc   = flag ? FLAG_COLORS[flag] : null;

  const riskColor = fdp === null ? DIM : fdp > 0.60 ? '#E24B4A' : fdp > 0.30 ? '#EF9F27' : '#22C55E';
  const bviColor  = bvi === null ? DIM : bvi >= 60 ? '#22C55E' : bvi >= 40 ? '#EF9F27' : '#E24B4A';

  return (
    <>
      <div
        onClick={onToggle}
        style={{
          display: 'grid',
          gridTemplateColumns: '2fr 1fr 1fr 1.2fr 1fr 1fr',
          padding: '13px 20px', cursor: 'pointer',
          borderBottom: `0.5px solid rgba(255,255,255,0.04)`,
          background: fc ? fc.bg : 'transparent',
          borderLeft: fc ? `3px solid ${fc.text}` : '3px solid transparent',
          transition: 'background .1s',
        }}
        onMouseEnter={e => { if (!fc) e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; }}
        onMouseLeave={e => { if (!fc) e.currentTarget.style.background = 'transparent'; }}
      >
        <div>
          <div style={{ fontSize: 13, color: '#fff', fontWeight: 500 }}>{row.name || '—'}</div>
          {row.error && <div style={{ fontSize: 11, color: '#E24B4A', marginTop: 2 }}>Scoring error</div>}
        </div>
        <div style={{ fontFamily: MONO, fontSize: 13, color: bviColor, fontWeight: 500 }}>
          {bvi !== null ? bvi.toFixed(1) : '—'}
        </div>
        <div style={{ fontFamily: MONO, fontSize: 13, color: riskColor, fontWeight: 500 }}>
          {fdp !== null ? fdp.toFixed(3) : '—'}
        </div>
        <div style={{ fontFamily: MONO, fontSize: 12, color: '#c0c0cc' }}>
          {row.loan_amount ? `₹${Number(row.loan_amount).toLocaleString('en-IN')}` : '—'}
        </div>
        <div>
          {row.trajectory ? (
            <span style={{
              fontSize: 11, padding: '3px 8px', borderRadius: 999,
              background: 'rgba(255,255,255,0.06)', color: '#c0c0cc',
              fontFamily: MONO, letterSpacing: '0.05em',
            }}>{row.trajectory}</span>
          ) : '—'}
        </div>
        <div>
          {hasOutcomes && fc ? (
            <span style={{ fontSize: 11, color: fc.text, fontFamily: MONO }}>{fc.label}</span>
          ) : (
            <span style={{ fontSize: 11, color: riskColor, fontFamily: MONO }}>
              {fdp === null ? '—' : fdp > 0.60 ? 'HIGH' : fdp > 0.30 ? 'MED' : 'LOW'}
            </span>
          )}
        </div>
      </div>

      {/* Expanded detail */}
      {expanded && (
        <div style={{
          padding: '16px 24px', background: 'rgba(255,255,255,0.015)',
          borderBottom: `0.5px solid rgba(255,255,255,0.04)`,
          borderLeft: fc ? `3px solid ${fc.text}44` : '3px solid transparent',
        }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            {row.risk_flags?.length > 0 && (
              <div>
                <div style={{ fontSize: 11, color: DIM, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>Risk Flags</div>
                {row.risk_flags.map((f, i) => (
                  <div key={i} style={{ fontSize: 12, color: '#E24B4A', marginBottom: 5 }}>· {f}</div>
                ))}
              </div>
            )}
            {row.missed_signals?.length > 0 && (
              <div>
                <div style={{ fontSize: 11, color: DIM, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>Missed Signals</div>
                {row.missed_signals.map((s, i) => (
                  <div key={i} style={{ fontSize: 12, color: '#EF9F27', marginBottom: 5 }}>· {s}</div>
                ))}
              </div>
            )}
          </div>
          {row.recommended_action && (
            <div style={{ marginTop: 14, padding: '10px 14px', background: 'rgba(255,255,255,0.03)', borderRadius: 8, fontSize: 12, color: '#c0c0cc' }}>
              <span style={{ color: DIM }}>Recommended: </span>{row.recommended_action}
            </div>
          )}
        </div>
      )}
    </>
  );
}

function WhyBlock({ row, accent }) {
  return (
    <div style={{ padding: '14px 18px', background: 'rgba(34,197,94,0.05)', borderRadius: 10, border: '0.5px solid rgba(34,197,94,0.15)' }}>
      <div style={{ fontSize: 13, fontWeight: 500, color: '#fff', marginBottom: 8 }}>{row.name}</div>
      <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
        <div style={{ fontFamily: MONO, fontSize: 11, color: DIM }}>
          BVI <span style={{ color: '#fff' }}>{row.bvi?.toFixed(1) ?? '—'}</span>
        </div>
        <div style={{ fontFamily: MONO, fontSize: 11, color: DIM }}>
          FDP <span style={{ color: '#E24B4A' }}>{row.fdp?.toFixed(3) ?? '—'}</span>
        </div>
        {row.loan_amount && (
          <div style={{ fontFamily: MONO, fontSize: 11, color: DIM }}>
            Loan <span style={{ color: '#fff' }}>₹{Number(row.loan_amount).toLocaleString('en-IN')}</span>
          </div>
        )}
      </div>
      {row.risk_flags?.length > 0 && (
        <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {row.risk_flags.map((f, i) => (
            <span key={i} style={{
              fontSize: 11, padding: '3px 8px', borderRadius: 6,
              background: 'rgba(226,75,74,0.12)', color: '#E24B4A',
              border: '0.5px solid rgba(226,75,74,0.25)',
            }}>{f}</span>
          ))}
        </div>
      )}
    </div>
  );
}

// ── History view ──────────────────────────────────────────────────────────────
function HistoryView({ accent, onBack }) {
  const [runs, setRuns]         = React.useState([]);
  const [loading, setLoading]   = React.useState(true);
  const [detail, setDetail]     = React.useState(null);
  const [detailLoading, setDetailLoading] = React.useState(false);

  React.useEffect(() => {
    apiGet('/api/backtest/history').then(res => {
      if (res?.runs) setRuns(res.runs);
      setLoading(false);
    });
  }, []);

  async function loadDetail(runId) {
    setDetailLoading(true);
    const res = await apiGet(`/api/backtest/history/${runId}`);
    if (res) setDetail(res);
    setDetailLoading(false);
  }

  if (detail) {
    return (
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: DIM, marginBottom: 24, cursor: 'pointer' }} onClick={() => setDetail(null)}>
          <span>← Back to history</span>
        </div>
        <ResultsView accent={accent} results={detail} onReset={() => setDetail(null)} onHistory={() => setDetail(null)} />
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 24, gap: 12 }}>
        <button onClick={onBack} style={{
          padding: '8px 16px', background: 'transparent', border: `0.5px solid ${BORDER}`,
          borderRadius: 8, color: DIM, fontSize: 12, cursor: 'pointer', fontFamily: 'var(--font-sans)',
        }}>← New run</button>
        <div style={{ fontSize: 15, fontWeight: 500 }}>Backtest History</div>
      </div>

      <div style={{ background: CARD, borderRadius: 14, border: `0.5px solid ${BORDER}`, overflow: 'hidden' }}>
        <div style={{
          display: 'grid', gridTemplateColumns: '1.5fr 0.8fr 0.8fr 0.8fr 0.8fr 0.6fr 60px',
          padding: '10px 20px', fontSize: 10.5, color: DIM,
          textTransform: 'uppercase', letterSpacing: '0.1em',
          borderBottom: `0.5px solid rgba(255,255,255,0.04)`,
        }}>
          <div>Date</div>
          <div>Loans</div>
          <div>High Risk</div>
          <div>Flagged</div>
          <div>Missed</div>
          <div>Mode</div>
          <div />
        </div>

        {loading ? (
          <div style={{ padding: 32, textAlign: 'center', color: DIM, fontSize: 13 }}>Loading…</div>
        ) : runs.length === 0 ? (
          <div style={{ padding: '48px 24px', textAlign: 'center' }}>
            <div style={{ fontSize: 28, marginBottom: 12 }}>◌</div>
            <div style={{ fontSize: 14, color: DIM }}>No backtest runs yet.</div>
          </div>
        ) : runs.map(r => {
          const s = r.summary || {};
          const date = new Date(r.run_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
          return (
            <div
              key={r.id}
              onClick={() => { setDetail(null); loadDetail(r.id); }}
              style={{
                display: 'grid', gridTemplateColumns: '1.5fr 0.8fr 0.8fr 0.8fr 0.8fr 0.6fr 60px',
                padding: '14px 20px', cursor: 'pointer',
                borderBottom: `0.5px solid rgba(255,255,255,0.04)`,
                transition: 'background .1s',
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
            >
              <div style={{ fontFamily: MONO, fontSize: 12, color: '#c0c0cc' }}>{date}</div>
              <div style={{ fontFamily: MONO, fontSize: 12, color: '#fff' }}>{s.total ?? r.loan_count ?? '—'}</div>
              <div style={{ fontFamily: MONO, fontSize: 12, color: '#E24B4A' }}>{s.high_risk ?? '—'}</div>
              <div style={{ fontFamily: MONO, fontSize: 12, color: '#22C55E' }}>{s.true_positives ?? s.correct_flag ?? '—'}</div>
              <div style={{ fontFamily: MONO, fontSize: 12, color: '#E24B4A' }}>{s.missed ?? '—'}</div>
              <div style={{ fontSize: 11, color: r.demo_mode ? '#EF9F27' : accent, fontFamily: MONO }}>
                {r.demo_mode ? 'DEMO' : 'LIVE'}
              </div>
              <div style={{ textAlign: 'right' }}>
                {detailLoading
                  ? <span style={{ fontSize: 11, color: DIM }}>…</span>
                  : <span style={{ fontSize: 11, color: accent }}>View →</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
