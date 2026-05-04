export const ALERT_TYPES = [
  { key: 'revenue_spike',  name: 'Revenue Spike',           desc: 'GST filings show >40% MoM revenue increase',  sev: 'pos', color: '#1D9E75', rupee: '+₹4.8L opportunity · 90 days', formula: 'Δ revenue × sector gross margin, projected 90 days' },
  { key: 'revenue_cliff',  name: 'Revenue Cliff',           desc: '>30% drop vs trailing 12-week average',        sev: 'crit', color: '#E24B4A', rupee: '~₹2.4L revenue at risk · 60 days', formula: 'Trailing 12w avg × drop % × 60 / 365' },
  { key: 'sentiment_drop', name: 'Sentiment Collapse',      desc: 'Customer reviews + social mentions going sour', sev: 'warn', color: '#EF9F27', rupee: '~₹1.1L revenue at risk · 90 days', formula: 'Sentiment delta × customer LTV × churn propensity' },
  { key: 'hiring_surge',   name: 'Hiring Surge',            desc: '3+ new EPFO contributions in 30 days',         sev: 'pos', color: '#1D9E75', rupee: '+₹12L capex capacity · 180 days', formula: 'New headcount × avg output × sector capex multiplier' },
  { key: 'hiring_freeze',  name: 'Hiring Freeze',           desc: 'Zero new contributions, attrition rising',      sev: 'warn', color: '#EF9F27', rupee: '~₹3.2L opex drag · 120 days', formula: 'Attrition × replacement cost + productivity gap' },
  { key: 'gst_miss',       name: 'GST Filing Miss',         desc: 'GSTR-1 or GSTR-3B past due date',              sev: 'crit', color: '#E24B4A', rupee: '~₹85K penalty + ITC at risk · 30 days', formula: 'Late fee + 18% interest + ITC lock × days late' },
  { key: 'supplier_stress',name: 'Supplier Payment Stress', desc: 'Late payments flagged by supplier network',     sev: 'warn', color: '#EF9F27', rupee: '~₹1.8L working-capital gap · 45 days', formula: 'Avg payable days delta × daily supplier spend' },
];

export const ACTION_PLAYBOOKS = {
  revenue_cliff: {
    headline: 'Arrest the revenue fall before your next GSTR cycle.',
    steps: [
      "Pull the top-20 customer list and call anyone who hasn't ordered in 45 days.",
      'Discount slow-moving SKUs by 8–12% for a 2-week flash window.',
      'File a pre-emptive restructure request with your lender — rates improve when BVI is 40+.',
    ],
    who: 'You directly + your CA',
    difficulty: 'medium',
    timeline: 'Act within 7 days',
  },
  gst_miss: {
    headline: 'File GSTR-3B today to stop interest + ITC bleed.',
    steps: [
      'Login to the GST portal and file GSTR-3B, even nil, to stop the clock.',
      'Pay the late fee — ₹50/day (CGST+SGST) capped at ₹5,000.',
      'Reconcile ITC for the missed period; unclaimed ITC lapses at year end.',
    ],
    who: 'Your CA',
    difficulty: 'easy',
    timeline: 'Act within 48 hours',
  },
  sentiment_drop: {
    headline: 'Respond to negative reviews within 72 hours to contain churn.',
    steps: [
      'Reply publicly to every 1- or 2-star review from the last 14 days.',
      'Offer a direct refund or replacement to the 3 most-vocal complainants.',
      'Brief your team on the most-cited issue; reviewable fixes beat marketing.',
    ],
    who: 'You directly',
    difficulty: 'easy',
    timeline: 'Act within 3 days',
  },
  revenue_spike: {
    headline: 'Lock the momentum in with a working-capital top-up.',
    steps: [
      'Open the pre-approved credit offer inside Pragma (expires in 14 days).',
      'Stock up ahead of the next 60-day demand curve for your sector.',
      'Renegotiate supplier terms — you have leverage at this BVI band.',
    ],
    who: 'You directly',
    difficulty: 'easy',
    timeline: 'Act within 14 days',
  },
  supplier_stress: {
    headline: 'Unlock working capital to clear the supplier backlog.',
    steps: [
      'List the 3 most-overdue supplier invoices and total the gap.',
      'Apply for a 90-day invoice-discounting line via the partner bank.',
      'Stagger payments — pay the two smallest in full, part-pay the largest.',
    ],
    who: 'Your CA + accounts team',
    difficulty: 'medium',
    timeline: 'Act within 10 days',
  },
  hiring_freeze: {
    headline: 'Stabilise the team before attrition compounds.',
    steps: [
      'One-on-one with each of the 3 most-tenured employees this week.',
      'Pay the pending EPFO contributions — compliance is a retention signal.',
      'Backfill the 2 critical roles at 85% of budgeted CTC via local referrals.',
    ],
    who: 'You directly',
    difficulty: 'hard',
    timeline: 'Act within 30 days',
  },
  hiring_surge: {
    headline: 'Convert the hiring wave into productive capacity.',
    steps: [
      'Lock a 30-60-90 onboarding plan per new hire this week.',
      'Consider a capex line to match new capacity with tooling.',
      'Revisit pricing — headcount-led growth carries margin risk if unpriced.',
    ],
    who: 'You + your COO',
    difficulty: 'medium',
    timeline: 'Act within 21 days',
  },
};
