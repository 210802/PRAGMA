import React from 'react';
import { ThemeCtx } from '../ThemeCtx';
import { apiPost } from '../lib/api';

const CARD  = '#111118';
const BORDER = 'rgba(255,255,255,0.08)';

function isValidEmail(s) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

export function ContactForm({ source = 'pilot' }) {
  const { accent } = React.useContext(ThemeCtx);
  const [form, setForm] = React.useState({ name: '', organisation: '', email: '', phone: '' });
  const [loading, setLoading] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const [error, setError] = React.useState('');

  const valid = (
    form.name.trim() &&
    form.organisation.trim() &&
    isValidEmail(form.email) &&
    form.phone.trim()
  );

  async function submit(e) {
    e.preventDefault();
    if (!valid) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiPost('/api/contact', { ...form, source });
      if (res) {
        setDone(true);
      } else {
        setError('Submission failed — please try again.');
      }
    } catch {
      setError('Network error — please try again.');
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div style={{
        padding: '32px', textAlign: 'center',
        background: CARD, borderRadius: 14,
        border: `0.5px solid ${accent}44`,
      }}>
        <div style={{ fontSize: 32, marginBottom: 12 }}>✓</div>
        <div style={{ fontSize: 16, fontWeight: 500, marginBottom: 6 }}>Thank you</div>
        <div style={{ fontSize: 13, color: '#8A8A99' }}>We'll be in touch within 24 hours.</div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Full Name">
          <Input
            value={form.name}
            onChange={v => setForm(f => ({ ...f, name: v }))}
            placeholder="Priya Sharma"
          />
        </Field>
        <Field label="Organisation">
          <Input
            value={form.organisation}
            onChange={v => setForm(f => ({ ...f, organisation: v }))}
            placeholder="NBFC / Bank name"
          />
        </Field>
        <Field label="Email">
          <Input
            type="email"
            value={form.email}
            onChange={v => setForm(f => ({ ...f, email: v }))}
            placeholder="priya@institution.in"
          />
        </Field>
        <Field label="Phone">
          <Input
            type="tel"
            value={form.phone}
            onChange={v => setForm(f => ({ ...f, phone: v }))}
            placeholder="+91 98765 43210"
          />
        </Field>
      </div>
      {error && <div style={{ fontSize: 12, color: '#E24B4A' }}>{error}</div>}
      <button
        type="submit"
        disabled={!valid || loading}
        style={{
          padding: '13px', background: valid && !loading ? accent : 'rgba(255,255,255,0.06)',
          border: 'none', borderRadius: 10, color: '#fff',
          fontSize: 14, fontWeight: 500,
          cursor: !valid || loading ? 'not-allowed' : 'pointer',
          opacity: !valid || loading ? 0.6 : 1,
          fontFamily: 'var(--font-sans)',
          transition: 'background .15s, opacity .15s',
        }}
      >
        {loading ? 'Submitting…' : 'Request Full Access →'}
      </button>
    </form>
  );
}

function Field({ label, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <label style={{ fontSize: 11, color: '#8A8A99', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
        {label}
      </label>
      {children}
    </div>
  );
}

function Input({ value, onChange, placeholder, type = 'text' }) {
  return (
    <input
      type={type}
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      style={{
        padding: '11px 13px', background: CARD,
        border: `0.5px solid ${BORDER}`, borderRadius: 8,
        color: '#fff', fontSize: 13, outline: 'none',
        fontFamily: 'var(--font-sans)',
      }}
    />
  );
}
