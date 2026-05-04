import React from 'react';
import { Link } from 'react-router-dom';
import { ThemeCtx } from '../ThemeCtx';
import { LogoLockup, solidBtn } from '../components/shared';

const BG    = '#0A0A0F';
const CARD  = '#111118';
const CARD2 = '#0E0E14';
const BORDER = 'rgba(255,255,255,0.06)';

const WORKFLOW = [
  {
    step: '01',
    title: 'Onboard your loan book',
    desc: 'Send us your borrower GSTINs via API or CSV upload. We match and start monitoring within minutes.',
    detail: ['REST API or CSV upload', 'GSTIN-based matching', 'Supports 1 to 500,000+ borrowers', 'Portfolio goes live in < 15 minutes'],
  },
  {
    step: '02',
    title: 'Monitor in real-time',
    desc: 'Every borrower gets a weekly BVI score and 180-day FDP. Continuously updated between scoring cycles.',
    detail: ['Weekly BVI refresh (Sunday 7 AM IST)', 'Intra-week alert triggers', 'Sector-adjusted benchmarks', 'Historical trajectory tracking'],
  },
  {
    step: '03',
    title: 'Get alerted before defaults',
    desc: 'Seven signal types fire when something changes. Each alert includes a pre-mapped action playbook.',
    detail: ['WhatsApp + email + webhook delivery', 'Alert triage by severity', 'Pre-mapped playbook per alert type', 'Rupee impact estimate included'],
  },
  {
    step: '04',
    title: 'Act with confidence',
    desc: 'Each alert links to the specific data points that triggered it. No black box, full explainability.',
    detail: ['Signal-level explanation', 'BVI sub-score drill-down', 'Peer benchmarking', 'Export for credit committee'],
  },
];

const STATS = [
  { v: '94.1%',  l: 'FDP accuracy (AUC 0.89)' },
  { v: '11.2M',  l: 'MSMEs monitored live'    },
  { v: '< 5min', l: 'Alert to lender delivery' },
  { v: '180d',   l: 'Forward default horizon'  },
];

const INTEGRATIONS = [
  { name: 'Loan Origination System',    how: 'Pull BVI + FDP during underwriting for instant credit decisioning' },
  { name: 'Portfolio Management System',how: 'Continuous risk monitoring; flag cohorts exceeding FDP threshold'  },
  { name: 'Collection System',          how: 'Auto-trigger early collection workflows when FDP > 0.55'           },
  { name: 'Core Banking System',        how: 'Feed Pragma risk data into existing credit risk models'            },
];

export function LendersPage() {
  const { accent } = React.useContext(ThemeCtx);

  return (
    <div style={{ color: '#fff', minHeight: '100vh' }}>
      <nav style={{ position: 'sticky', top: 0, zIndex: 40, padding: '18px 48px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(10,10,15,0.85)', backdropFilter: 'blur(16px)', borderBottom: `0.5px solid ${BORDER}` }}>
        <Link to="/" style={{ textDecoration: 'none' }}><LogoLockup accent={accent} /></Link>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <Link to="/product" style={{ fontSize: 13, color: '#a0a0af', textDecoration: 'none' }}>Product</Link>
          <Link to="/methodology" style={{ fontSize: 13, color: '#a0a0af', textDecoration: 'none' }}>Methodology</Link>
          <Link to="/signin"><button style={solidBtn(accent)}>Get access</button></Link>
        </div>
      </nav>

      {/* Hero */}
      <section style={{ padding: '100px 48px 80px', borderBottom: `0.5px solid ${BORDER}` }}>
        <div style={{ maxWidth: 1240, margin: '0 auto' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: accent, letterSpacing: '0.18em', marginBottom: 16 }}>FOR NBFCS &amp; BANKS</div>
          <h1 style={{ fontSize: 'clamp(36px, 5vw, 68px)', fontWeight: 500, letterSpacing: '-0.025em', lineHeight: 1.05, marginBottom: 20, maxWidth: 820 }}>
            Know your entire MSME portfolio. Before the NPA clock starts.
          </h1>
          <p style={{ fontSize: 17, color: '#8A8A99', lineHeight: 1.65, maxWidth: 640, marginBottom: 48 }}>
            Pragma gives every NBFC and bank a real-time risk layer over their MSME loan book — without changing your existing systems.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 24, maxWidth: 900 }}>
            {STATS.map(s => (
              <div key={s.l}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 28, fontWeight: 500, color: '#fff', letterSpacing: '-0.02em' }}>{s.v}</div>
                <div style={{ fontSize: 11, color: '#6a6a7a', textTransform: 'uppercase', letterSpacing: '0.12em', marginTop: 5 }}>{s.l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section style={{ padding: '100px 48px', borderBottom: `0.5px solid ${BORDER}` }}>
        <div style={{ maxWidth: 1240, margin: '0 auto' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#6a6a7a', letterSpacing: '0.18em', marginBottom: 12 }}>HOW IT WORKS</div>
          <h2 style={{ fontSize: 'clamp(26px, 3vw, 44px)', fontWeight: 500, letterSpacing: '-0.02em', marginBottom: 56 }}>
            Deploy in four steps.
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            {WORKFLOW.map(w => (
              <div key={w.step} style={{ padding: '32px 32px', background: CARD, border: `0.5px solid ${BORDER}`, borderRadius: 16 }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: accent, letterSpacing: '0.14em', marginBottom: 12 }}>{w.step}</div>
                <h3 style={{ fontSize: 20, fontWeight: 500, marginBottom: 10, letterSpacing: '-0.01em' }}>{w.title}</h3>
                <p style={{ fontSize: 14, color: '#8A8A99', lineHeight: 1.6, marginBottom: 20 }}>{w.desc}</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {w.detail.map(d => (
                    <div key={d} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 13, color: '#c0c0cc' }}>
                      <span style={{ color: accent, flexShrink: 0, marginTop: 1 }}>✓</span>
                      {d}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Integration targets */}
      <section style={{ padding: '100px 48px', borderBottom: `0.5px solid ${BORDER}`, background: '#07070B' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#6a6a7a', letterSpacing: '0.18em', marginBottom: 12 }}>INTEGRATIONS</div>
          <h2 style={{ fontSize: 'clamp(26px, 3vw, 44px)', fontWeight: 500, letterSpacing: '-0.02em', marginBottom: 20 }}>
            Plugs into your stack.
          </h2>
          <p style={{ fontSize: 15, color: '#8A8A99', maxWidth: 580, marginBottom: 52, lineHeight: 1.6 }}>
            Pragma exposes a simple REST API. Connect it to your LOS, PMS, or core banking system in hours — not months.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0, background: CARD, border: `0.5px solid ${BORDER}`, borderRadius: 16, overflow: 'hidden' }}>
            {INTEGRATIONS.map((it, i) => (
              <div key={it.name} style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 32, padding: '22px 28px', borderBottom: i < INTEGRATIONS.length - 1 ? `0.5px solid ${BORDER}` : 'none', alignItems: 'start' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: '#fff' }}>{it.name}</div>
                <div style={{ fontSize: 13, color: '#8A8A99', lineHeight: 1.55 }}>{it.how}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 32, padding: '20px 28px', background: CARD2, border: `0.5px solid ${accent}22`, borderRadius: 12, display: 'flex', gap: 20, alignItems: 'center' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: accent, letterSpacing: '0.14em', flexShrink: 0 }}>API SNIPPET</div>
            <code style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#c0c0cc', flex: 1 }}>
              {'GET /api/business/{gstin}/score  →  { bvi: 74, fdp: 0.14, traj: "SCALING" }'}
            </code>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding: '80px 48px' }}>
        <div style={{ maxWidth: 680, margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ fontSize: 34, fontWeight: 500, letterSpacing: '-0.02em', marginBottom: 14 }}>
            Start monitoring your portfolio.
          </h2>
          <p style={{ fontSize: 14, color: '#8A8A99', marginBottom: 32, lineHeight: 1.6 }}>
            We'll review your application within 24 hours. No lock-in — start with a 30-day pilot on your existing book.
          </p>
          <Link to="/signin"><button style={{ ...solidBtn(accent), padding: '14px 32px', fontSize: 15 }}>Request API access →</button></Link>
        </div>
      </section>
    </div>
  );
}
