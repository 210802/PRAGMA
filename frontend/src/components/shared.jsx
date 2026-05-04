import React from 'react';
import { ThemeCtx } from '../ThemeCtx';
import { ALERT_TYPES, ACTION_PLAYBOOKS } from './data';

export function LogoLockup({ accent, color = '#fff' }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <svg width="22" height="22" viewBox="0 0 22 22">
        <circle cx="11" cy="11" r="10" fill="none" stroke={accent} strokeWidth="1.5" />
        <circle cx="11" cy="11" r="5" fill={accent} />
        <circle cx="11" cy="11" r="2" fill="#0A0A0F" />
      </svg>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 500, color, letterSpacing: '0.18em' }}>PRAGMA</div>
    </div>
  );
}

export function ghostBtn() {
  return {
    padding: '9px 18px', background: 'transparent', color: '#fff',
    border: '1px solid rgba(255,255,255,0.18)', borderRadius: 8,
    fontSize: 13, fontWeight: 500, cursor: 'pointer',
    fontFamily: 'var(--font-sans)',
  };
}

export function solidBtn(accent) {
  return {
    padding: '9px 18px', background: accent, color: '#fff',
    border: 'none', borderRadius: 8,
    fontSize: 13, fontWeight: 500, cursor: 'pointer',
    fontFamily: 'var(--font-sans)',
    boxShadow: `0 4px 20px ${accent}44`,
  };
}

export function ActionCard({ type }) {
  const { accent } = React.useContext(ThemeCtx);
  const pb = ACTION_PLAYBOOKS[type];
  const at = ALERT_TYPES.find(t => t.key === type);
  if (!pb || !at) return null;
  const diffColor = pb.difficulty === 'easy' ? accent : pb.difficulty === 'hard' ? '#E24B4A' : '#EF9F27';
  return (
    <div style={{
      padding: 28, borderRadius: 16,
      background: `linear-gradient(160deg, ${at.color}12 0%, #0F0F15 50%)`,
      border: `1px solid ${at.color}44`,
      display: 'flex', flexDirection: 'column',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: at.color, letterSpacing: '0.18em' }}>
          ⟶ PRE-MAPPED ACTION
        </div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#6a6a7a', letterSpacing: '0.1em' }}>{pb.timeline.toUpperCase()}</div>
      </div>
      <div style={{ fontSize: 20, fontWeight: 500, color: '#fff', letterSpacing: '-0.01em', lineHeight: 1.35, marginBottom: 10 }}>
        {pb.headline}
      </div>
      <div style={{
        padding: '10px 14px', background: 'rgba(0,0,0,0.3)', borderRadius: 8,
        fontFamily: 'var(--font-mono)', fontSize: 12, color: at.color,
        marginBottom: 18, border: `0.5px solid ${at.color}33`,
      }}>
        ₹ {at.rupee}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
        {pb.steps.map((s, i) => (
          <div key={i} style={{ display: 'flex', gap: 14, fontSize: 13, color: '#c0c0cc', lineHeight: 1.55 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: at.color, flexShrink: 0, width: 16, paddingTop: 1 }}>0{i + 1}</span>
            {s}
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 16, borderTop: '0.5px solid rgba(255,255,255,0.06)' }}>
        <div style={{ padding: '4px 10px', borderRadius: 6, background: 'rgba(255,255,255,0.04)', fontSize: 11, color: '#a0a0af', display: 'flex', gap: 6, alignItems: 'center' }}>
          <span style={{ color: '#6a6a7a' }}>Owner:</span> {pb.who}
        </div>
        <div style={{ padding: '4px 10px', borderRadius: 6, background: 'rgba(255,255,255,0.04)', fontSize: 11, color: diffColor, textTransform: 'capitalize' }}>
          {pb.difficulty}
        </div>
      </div>
    </div>
  );
}
