import React from 'react';
import { Link } from 'react-router-dom';
import { ThemeCtx } from '../ThemeCtx';
import { LogoLockup, solidBtn } from '../components/shared';

const BG    = '#0A0A0F';
const CARD  = '#111118';
const CARD2 = '#0E0E14';
const BORDER = 'rgba(255,255,255,0.06)';

const DATA_SOURCES = [
  {
    category: 'Tax & Compliance',
    color: '#A78BFA',
    sources: [
      { name: 'GSTR-1',  freq: 'Monthly',  signal: 'B2B / B2C turnover, invoice count, customer diversification' },
      { name: 'GSTR-3B', freq: 'Monthly',  signal: 'Net tax liability, input credit utilisation, filing regularity' },
      { name: 'TDS data',freq: 'Quarterly',signal: 'Vendor payment behaviour, payroll consistency' },
    ],
  },
  {
    category: 'Employment',
    color: '#34D399',
    sources: [
      { name: 'EPFO ECR',   freq: 'Monthly', signal: 'Headcount changes, salary continuity, staff churn proxy' },
      { name: 'ESIC',       freq: 'Monthly', signal: 'Active employee confirmation, sector classification' },
    ],
  },
  {
    category: 'Business Registry',
    color: '#60A5FA',
    sources: [
      { name: 'MCA21',       freq: 'Real-time', signal: 'Director changes, registered capital, filing defaults' },
      { name: 'Udyam / MSME',freq: 'Snapshot',  signal: 'Classification, sector, registration validity' },
    ],
  },
  {
    category: 'Digital & Geo Signals',
    color: '#F59E0B',
    sources: [
      { name: 'Google Business',  freq: 'Weekly',  signal: 'Rating trajectory, review velocity, listing activity' },
      { name: 'Geo foot-traffic', freq: 'Weekly',  signal: 'Aggregated visit proxy, operating hours stability' },
      { name: 'Social presence',  freq: 'Bi-weekly',signal: 'Mention frequency, sentiment trend' },
    ],
  },
];

const BVI_WEIGHTS = [
  { name: 'Financial Discipline', weight: 20, desc: 'GST filing regularity, TDS compliance, credit utilisation pattern across past 12 months.' },
  { name: 'Revenue Momentum',     weight: 25, desc: 'Trailing 12-week GSTR-1 trend vs sector baseline. Captures acceleration and deceleration.' },
  { name: 'Customer Equity',      weight: 20, desc: 'Google ratings trajectory, review velocity (not just rating), social mention trend.' },
  { name: 'Operational Stability',weight: 20, desc: 'EPFO headcount movement, staff churn signal, operating hours consistency from geo data.' },
  { name: 'Market Position',      weight: 15, desc: 'Geo density relative to competitors, foot traffic proxy, sector-adjusted benchmarks.' },
];

const MODEL_STATS = [
  { v: '4.2M',  l: 'Labelled default events (training set)' },
  { v: '4 yrs', l: 'Historical data window' },
  { v: '0.89',  l: 'AUC-ROC on holdout set' },
  { v: '94.1%', l: 'Calibration accuracy at 180-day horizon' },
  { v: 'Weekly',l: 'Full score recompute cadence' },
  { v: '40+',   l: 'Input signals per business' },
];

export function MethodologyPage() {
  const { accent } = React.useContext(ThemeCtx);

  return (
    <div style={{ color: '#fff', minHeight: '100vh' }}>
      <nav style={{ position: 'sticky', top: 0, zIndex: 40, padding: '18px 48px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(10,10,15,0.85)', backdropFilter: 'blur(16px)', borderBottom: `0.5px solid ${BORDER}` }}>
        <Link to="/" style={{ textDecoration: 'none' }}><LogoLockup accent={accent} /></Link>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <Link to="/product" style={{ fontSize: 13, color: '#a0a0af', textDecoration: 'none' }}>Product</Link>
          <Link to="/lenders" style={{ fontSize: 13, color: '#a0a0af', textDecoration: 'none' }}>For Lenders</Link>
          <Link to="/signin"><button style={solidBtn(accent)}>Get access</button></Link>
        </div>
      </nav>

      {/* Hero */}
      <section style={{ padding: '100px 48px 80px', borderBottom: `0.5px solid ${BORDER}` }}>
        <div style={{ maxWidth: 1240, margin: '0 auto' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: accent, letterSpacing: '0.18em', marginBottom: 16 }}>METHODOLOGY</div>
          <h1 style={{ fontSize: 'clamp(36px, 5vw, 68px)', fontWeight: 500, letterSpacing: '-0.025em', lineHeight: 1.05, marginBottom: 20, maxWidth: 820 }}>
            How Pragma scores a business.
          </h1>
          <p style={{ fontSize: 17, color: '#8A8A99', lineHeight: 1.65, maxWidth: 680, marginBottom: 48 }}>
            No black box. Every signal, every weight, every threshold — documented here. We believe lenders and borrowers both deserve to understand how credit decisions are made.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20, maxWidth: 900 }}>
            {MODEL_STATS.map(s => (
              <div key={s.l} style={{ padding: '20px 24px', background: CARD, border: `0.5px solid ${BORDER}`, borderRadius: 12 }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 26, fontWeight: 500, color: '#fff', letterSpacing: '-0.02em', marginBottom: 6 }}>{s.v}</div>
                <div style={{ fontSize: 12, color: '#6a6a7a', textTransform: 'uppercase', letterSpacing: '0.12em' }}>{s.l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Data Sources */}
      <section style={{ padding: '100px 48px', borderBottom: `0.5px solid ${BORDER}` }}>
        <div style={{ maxWidth: 1240, margin: '0 auto' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#6a6a7a', letterSpacing: '0.18em', marginBottom: 12 }}>DATA INPUTS</div>
          <h2 style={{ fontSize: 'clamp(26px, 3vw, 44px)', fontWeight: 500, letterSpacing: '-0.02em', marginBottom: 16 }}>
            40+ signals. All public. All verified.
          </h2>
          <p style={{ fontSize: 15, color: '#8A8A99', maxWidth: 620, marginBottom: 52, lineHeight: 1.6 }}>
            Every data point Pragma uses is sourced from official government registries or aggregated anonymised public signals. No bank account access. No private financials.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {DATA_SOURCES.map(cat => (
              <div key={cat.category}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 12 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: cat.color }} />
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: cat.color, letterSpacing: '0.14em' }}>{cat.category.toUpperCase()}</div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 0, background: CARD, border: `0.5px solid ${BORDER}`, borderRadius: 14, overflow: 'hidden' }}>
                  {cat.sources.map((src, i) => (
                    <div key={src.name} style={{ display: 'grid', gridTemplateColumns: '160px 100px 1fr', gap: 24, padding: '18px 24px', borderBottom: i < cat.sources.length - 1 ? `0.5px solid ${BORDER}` : 'none', alignItems: 'start' }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: '#fff' }}>{src.name}</div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#6a6a7a', paddingTop: 1 }}>{src.freq}</div>
                      <div style={{ fontSize: 13, color: '#8A8A99', lineHeight: 1.55 }}>{src.signal}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BVI Weights */}
      <section style={{ padding: '100px 48px', borderBottom: `0.5px solid ${BORDER}`, background: '#07070B' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#6a6a7a', letterSpacing: '0.18em', marginBottom: 12 }}>BVI COMPOSITION</div>
          <h2 style={{ fontSize: 'clamp(26px, 3vw, 44px)', fontWeight: 500, letterSpacing: '-0.02em', marginBottom: 16 }}>
            Five sub-scores. One composite.
          </h2>
          <p style={{ fontSize: 15, color: '#8A8A99', maxWidth: 600, marginBottom: 52, lineHeight: 1.6 }}>
            The Business Vitality Index aggregates five sector-adjusted sub-scores into a single 0–100 composite. All weights are fixed, not tuned per-lender.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {BVI_WEIGHTS.map(s => (
              <div key={s.name} style={{ padding: '24px 28px', background: CARD, border: `0.5px solid ${BORDER}`, borderRadius: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <div style={{ fontSize: 15, fontWeight: 500 }}>{s.name}</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: accent }}>{s.weight} pts</div>
                </div>
                <div style={{ height: 3, background: BORDER, borderRadius: 99, marginBottom: 12, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${s.weight * 4}%`, background: accent, borderRadius: 99 }} />
                </div>
                <p style={{ fontSize: 13, color: '#8A8A99', lineHeight: 1.6, margin: 0 }}>{s.desc}</p>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 24, padding: '18px 24px', background: CARD2, border: `0.5px solid ${accent}22`, borderRadius: 12, fontSize: 13, color: '#8A8A99', lineHeight: 1.6 }}>
            <span style={{ color: accent, fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '0.12em' }}>SECTOR ADJUSTMENT · </span>
            Each sub-score is benchmarked against the business's own sector (retail, manufacturing, services, F&amp;B, etc.) before being combined. A score of 74 for a textile exporter means something different than 74 for a restaurant — Pragma accounts for this.
          </div>
        </div>
      </section>

      {/* FDP model */}
      <section style={{ padding: '100px 48px', borderBottom: `0.5px solid ${BORDER}` }}>
        <div style={{ maxWidth: 1240, margin: '0 auto' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#6a6a7a', letterSpacing: '0.18em', marginBottom: 12 }}>FORWARD DEFAULT PROBABILITY</div>
          <h2 style={{ fontSize: 'clamp(26px, 3vw, 44px)', fontWeight: 500, letterSpacing: '-0.02em', marginBottom: 16 }}>
            Trained on 4.2M real defaults.
          </h2>
          <p style={{ fontSize: 15, color: '#8A8A99', maxWidth: 620, marginBottom: 52, lineHeight: 1.6 }}>
            The FDP model is a gradient-boosted classifier trained on four years of labelled NPA events across Indian MSME lenders. It outputs a calibrated probability — not a score — that a given business will default within the next 180 days.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            {[
              { title: 'Training data',     body: '4.2M labelled default / non-default events from 2020–2024, spanning 11+ MSME sectors and 22 states.' },
              { title: 'Feature set',       body: 'BVI sub-scores, 12-week GST trend delta, EPFO headcount change, geo foot-traffic delta, sector macro index.' },
              { title: 'Model type',        body: 'Gradient-boosted ensemble (XGBoost) with Platt scaling for probability calibration. Retrained quarterly.' },
              { title: 'Validation',        body: 'Hold-out set AUC 0.89. Calibration RMSE < 0.03 across all FDP deciles on 2024 out-of-sample data.' },
            ].map(card => (
              <div key={card.title} style={{ padding: '26px 28px', background: CARD, border: `0.5px solid ${BORDER}`, borderRadius: 14 }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: accent, letterSpacing: '0.12em', marginBottom: 10 }}>{card.title.toUpperCase()}</div>
                <p style={{ fontSize: 14, color: '#c0c0cc', lineHeight: 1.65, margin: 0 }}>{card.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Update cadence */}
      <section style={{ padding: '80px 48px', background: '#07070B' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#6a6a7a', letterSpacing: '0.18em', marginBottom: 12 }}>UPDATE CADENCE</div>
          <h2 style={{ fontSize: 'clamp(22px, 2.5vw, 36px)', fontWeight: 500, letterSpacing: '-0.02em', marginBottom: 36 }}>
            When does data refresh?
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0, background: CARD, border: `0.5px solid ${BORDER}`, borderRadius: 14, overflow: 'hidden', maxWidth: 800 }}>
            {[
              { event: 'BVI full recompute',          when: 'Every Sunday, 07:00 IST' },
              { event: 'FDP update',                  when: 'Every Sunday, alongside BVI' },
              { event: 'Intra-week alert trigger',    when: 'Within 2 hours of GST filing detection' },
              { event: 'Geo / digital signal refresh',when: 'Every 72 hours' },
              { event: 'EPFO headcount update',       when: 'Monthly (post ECR filing window)' },
              { event: 'Alert delivery to lender',    when: 'Within 5 minutes of trigger' },
            ].map((row, i, arr) => (
              <div key={row.event} style={{ display: 'grid', gridTemplateColumns: '1fr 220px', gap: 24, padding: '16px 24px', borderBottom: i < arr.length - 1 ? `0.5px solid ${BORDER}` : 'none', alignItems: 'center' }}>
                <div style={{ fontSize: 13, color: '#c0c0cc' }}>{row.event}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: accent }}>{row.when}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
