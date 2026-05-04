import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ThemeCtx } from '../ThemeCtx';
import { LogoLockup, solidBtn } from '../components/shared';

const BG    = '#0A0A0F';
const CARD  = '#111118';
const CARD2 = '#0E0E14';
const BORDER = 'rgba(255,255,255,0.06)';

const PAGE_META = {
  docs: {
    label: 'API DOCS',
    title: 'Documentation',
    sub: 'REST API reference, SDKs, and integration guides.',
  },
  about: {
    label: 'ABOUT',
    title: 'About Pragma',
    sub: 'Building the credit intelligence layer for India\'s 63 million MSMEs.',
  },
  security: {
    label: 'SECURITY',
    title: 'Security & Compliance',
    sub: 'How we protect your data and maintain regulatory compliance.',
  },
  contact: {
    label: 'CONTACT',
    title: 'Get in touch',
    sub: 'Reach the right team directly.',
  },
};

function DocsContent({ accent }) {
  const ENDPOINTS = [
    { method: 'GET',  path: '/api/business/{gstin}/score',   desc: 'Fetch BVI + FDP + trajectory for a single GSTIN' },
    { method: 'POST', path: '/api/portfolio/batch',           desc: 'Score up to 1,000 GSTINs in a single request' },
    { method: 'GET',  path: '/api/business/{gstin}/alerts',   desc: 'List all alerts fired for a GSTIN in the last 90 days' },
    { method: 'GET',  path: '/api/business/{gstin}/history',  desc: 'BVI time-series (up to 52 weeks)' },
    { method: 'POST', path: '/api/portfolio/upload',          desc: 'Bulk import via CSV — returns job ID for async processing' },
    { method: 'GET',  path: '/api/jobs/{job_id}',             desc: 'Poll bulk import job status and download results' },
  ];

  const METHOD_COLOR = { GET: '#34D399', POST: '#60A5FA', DELETE: '#E24B4A' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
      <div style={{ padding: '20px 24px', background: CARD2, border: `0.5px solid ${accent}22`, borderRadius: 12 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: accent, letterSpacing: '0.14em', marginBottom: 10 }}>BASE URL</div>
        <code style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: '#c0c0cc' }}>https://api.pragma.in/v1</code>
      </div>

      <div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#6a6a7a', letterSpacing: '0.14em', marginBottom: 14 }}>AUTHENTICATION</div>
        <div style={{ padding: '18px 22px', background: CARD, border: `0.5px solid ${BORDER}`, borderRadius: 12, fontSize: 13, color: '#c0c0cc', lineHeight: 1.65 }}>
          All requests require an <code style={{ fontFamily: 'var(--font-mono)', color: accent, background: `${accent}18`, padding: '1px 6px', borderRadius: 4 }}>Authorization: Bearer sk-pragma-...</code> header. API keys are issued per organisation and scoped by role.
        </div>
      </div>

      <div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#6a6a7a', letterSpacing: '0.14em', marginBottom: 14 }}>ENDPOINTS</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0, background: CARD, border: `0.5px solid ${BORDER}`, borderRadius: 14, overflow: 'hidden' }}>
          {ENDPOINTS.map((ep, i) => (
            <div key={ep.path} style={{ display: 'grid', gridTemplateColumns: '56px 1fr', gap: 18, padding: '16px 22px', borderBottom: i < ENDPOINTS.length - 1 ? `0.5px solid ${BORDER}` : 'none', alignItems: 'start' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: METHOD_COLOR[ep.method] || '#fff', letterSpacing: '0.08em', paddingTop: 2 }}>{ep.method}</div>
              <div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: '#fff', marginBottom: 4 }}>{ep.path}</div>
                <div style={{ fontSize: 12, color: '#8A8A99' }}>{ep.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ padding: '20px 24px', background: CARD2, border: `0.5px solid ${BORDER}`, borderRadius: 12 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#6a6a7a', letterSpacing: '0.14em', marginBottom: 12 }}>SAMPLE RESPONSE</div>
        <pre style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#c0c0cc', margin: 0, lineHeight: 1.7, overflow: 'auto' }}>{`{
  "gstin": "27AABCU9603R1ZX",
  "bvi": 74,
  "fdp": 0.14,
  "trajectory": "SCALING",
  "score_date": "2026-04-27",
  "sub_scores": {
    "financial_discipline": 14.8,
    "revenue_momentum":     22.1,
    "customer_equity":      15.2,
    "operational_stability":14.0,
    "market_position":      7.9
  }
}`}</pre>
      </div>

      <div style={{ fontSize: 13, color: '#6a6a7a', textAlign: 'center', paddingTop: 8 }}>
        Full reference docs and SDKs (Node.js, Python) coming Q3 2026. <Link to="/signin" style={{ color: accent, textDecoration: 'none' }}>Request early access →</Link>
      </div>
    </div>
  );
}

function AboutContent({ accent }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 48 }}>

      {/* Founder card */}
      <div style={{ padding: '32px 32px', background: CARD, border: `0.5px solid ${accent}33`, borderRadius: 18, display: 'flex', gap: 28, alignItems: 'flex-start' }}>
        <div style={{ width: 60, height: 60, borderRadius: '50%', background: `${accent}22`, border: `1.5px solid ${accent}55`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-mono)', fontSize: 18, color: accent, flexShrink: 0 }}>
          VT
        </div>
        <div>
          <div style={{ fontSize: 20, fontWeight: 500, marginBottom: 4 }}>Vaibhav Tripathi</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: accent, letterSpacing: '0.1em', marginBottom: 14 }}>FOUNDER · PRAGMA</div>
          <div style={{ fontSize: 13, color: '#8A8A99', lineHeight: 1.6 }}>Building predictive credit infrastructure for India's 63 million MSMEs. Based in Lucknow.</div>
        </div>
      </div>

      {/* Founder story */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <p style={{ fontSize: 16, color: '#c0c0cc', lineHeight: 1.8, margin: 0 }}>
          India has 63 million MSMEs. They employ 110 million people and contribute nearly a third of the country's GDP. Yet the overwhelming majority of them have never received a single rupee of formal credit — not because they are bad businesses, but because no one could prove they were good ones.
        </p>
        <p style={{ fontSize: 16, color: '#c0c0cc', lineHeight: 1.8, margin: 0 }}>
          The gap isn't one of willingness. NBFCs and banks want to lend to MSMEs. The gap is one of information. Traditional credit bureaus were built for salaried employees with salary slips, ITRs, and credit card histories. An auto-parts fabricator in Lucknow or a textile trader in Surat has none of those. But they have a GST return filed every month, EPFO records that track their workforce, a Google rating that their customers update every week, and transaction data that tells you exactly how their cash flows move.
        </p>
        <p style={{ fontSize: 16, color: '#c0c0cc', lineHeight: 1.8, margin: 0 }}>
          Pragma was built to read that signal. We synthesise 40+ real-time data streams — all public, all government-verified — into a single score that tells a lender, within minutes, whether a business is healthy, deteriorating, or headed toward default. Not as a judgement, but as a fact. And we give that same score back to the business owner, so they can see exactly what the lender sees, fix what can be fixed, and access the capital they've always deserved.
        </p>
      </div>

      {/* Mission card */}
      <div style={{ padding: '28px 30px', background: CARD2, border: `0.5px solid ${accent}22`, borderRadius: 14 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: accent, letterSpacing: '0.14em', marginBottom: 14 }}>THE MISSION</div>
        <div style={{ fontSize: 18, fontWeight: 500, lineHeight: 1.4, color: '#fff', marginBottom: 12 }}>
          Make credit as automatic as GST compliance.
        </div>
        <div style={{ fontSize: 14, color: '#8A8A99', lineHeight: 1.65 }}>
          A business that files on time, pays its employees, and grows its customer base should never have to wait six months for a working capital loan. Pragma makes that possible — by turning public data into trust, at machine speed.
        </div>
      </div>

      {/* Built in */}
      <div style={{ padding: '18px 24px', background: CARD, border: `0.5px solid ${BORDER}`, borderRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#6a6a7a', letterSpacing: '0.14em' }}>BUILT IN</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: '#fff' }}>Lucknow, India</div>
      </div>
    </div>
  );
}

function SecurityContent({ accent }) {
  const ITEMS = [
    { title: 'Data encryption',         body: 'All data at rest encrypted with AES-256. TLS 1.3 enforced for all API traffic.' },
    { title: 'Access control',          body: 'Role-based API keys with scope restrictions. No shared credentials. Audit log for all key usage.' },
    { title: 'Data minimisation',       body: 'Pragma processes only publicly available signals. No bank statements, private financials, or personal identity data stored.' },
    { title: 'DPDP Act compliance',     body: 'Data handling aligned with India\'s Digital Personal Data Protection Act 2023. Data localisation within AWS ap-south-1 (Mumbai).' },
    { title: 'RBI guidelines',          body: 'Designed in consultation with RBI\'s MSME lending guidelines and the NBFC Regulatory Framework.' },
    { title: 'Penetration testing',     body: 'Annual third-party penetration test. Bug bounty programme open to researchers.' },
    { title: 'SOC 2 Type II',           body: 'In progress. Target certification: Q4 2026.' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {ITEMS.map(item => (
        <div key={item.title} style={{ padding: '22px 24px', background: CARD, border: `0.5px solid ${BORDER}`, borderRadius: 14 }}>
          <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 8 }}>{item.title}</div>
          <div style={{ fontSize: 13, color: '#8A8A99', lineHeight: 1.6 }}>{item.body}</div>
        </div>
      ))}
      <div style={{ marginTop: 12, fontSize: 13, color: '#6a6a7a', textAlign: 'center' }}>
        Security questions? <a href="mailto:security@pragma.in" style={{ color: accent, textDecoration: 'none' }}>security@pragma.in</a>
      </div>
    </div>
  );
}

function ContactContent({ accent }) {
  const CONTACTS = [
    { team: 'Sales & Partnerships',  email: 'sales@pragma.in',        desc: 'NBFC / bank integrations, enterprise pricing, demo requests' },
    { team: 'MSME Support',          email: 'msme@pragma.in',          desc: 'Questions about your BVI score or credit offer matching' },
    { team: 'Field Agent Recruitment', email: 'agents@pragma.in',     desc: 'Field agent applications and onboarding queries' },
    { team: 'Press & Media',         email: 'press@pragma.in',         desc: 'Media enquiries, data for journalists, speaking requests' },
    { team: 'Security',              email: 'security@pragma.in',      desc: 'Vulnerability disclosure, compliance questions' },
    { team: 'General',               email: 'hello@pragma.in',         desc: 'Everything else' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0, background: CARD, border: `0.5px solid ${BORDER}`, borderRadius: 16, overflow: 'hidden' }}>
      {CONTACTS.map((c, i) => (
        <div key={c.team} style={{ padding: '22px 28px', borderBottom: i < CONTACTS.length - 1 ? `0.5px solid ${BORDER}` : 'none' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
            <div style={{ fontSize: 14, fontWeight: 500 }}>{c.team}</div>
            <a href={`mailto:${c.email}`} style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: accent, textDecoration: 'none' }}>{c.email}</a>
          </div>
          <div style={{ fontSize: 13, color: '#8A8A99' }}>{c.desc}</div>
        </div>
      ))}
    </div>
  );
}

const CONTENT = { docs: DocsContent, about: AboutContent, security: SecurityContent, contact: ContactContent };

export function InfoPage({ type }) {
  const { accent } = React.useContext(ThemeCtx);
  const navigate = useNavigate();
  const meta = PAGE_META[type] || PAGE_META.about;
  const Content = CONTENT[type] || AboutContent;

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

      <section style={{ padding: '80px 48px 56px', borderBottom: `0.5px solid ${BORDER}` }}>
        <div style={{ maxWidth: 860, margin: '0 auto' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: accent, letterSpacing: '0.18em', marginBottom: 14 }}>{meta.label}</div>
          <h1 style={{ fontSize: 'clamp(32px, 4vw, 56px)', fontWeight: 500, letterSpacing: '-0.025em', lineHeight: 1.1, marginBottom: 16 }}>
            {meta.title}
          </h1>
          <p style={{ fontSize: 16, color: '#8A8A99', lineHeight: 1.65 }}>{meta.sub}</p>
        </div>
      </section>

      <section style={{ padding: '64px 48px 100px' }}>
        <div style={{ maxWidth: 860, margin: '0 auto' }}>
          <Content accent={accent} />
        </div>
      </section>
    </div>
  );
}
