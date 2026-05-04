import { getAuthHeaders } from '../lib/api';

const TIMEOUT_MS = 25000;

export async function analyzeInsight(input, options = {}) {
  const { businessId, context } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch('/api/ai/insight', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify({
        input: input.trim(),
        ...(businessId && { business_id: businessId }),
        ...(context   && { context }),
      }),
      signal: controller.signal,
    });

    const data = await res.json();

    if (!res.ok || !data.success) {
      return { ok: false, error: data.error || `Server error (${res.status})` };
    }

    return {
      ok: true,
      output: {
        risks:         data.output?.risks         || [],
        anomalies:     data.output?.anomalies     || [],
        early_signals: data.output?.early_signals || [],
        actions:       data.output?.actions       || [],
        raw:           data.output?.raw           || null,
      },
    };
  } catch (err) {
    if (err.name === 'AbortError') {
      return { ok: false, error: 'Request timed out. Please try again.' };
    }
    return { ok: false, error: err.message || 'Something went wrong.' };
  } finally {
    clearTimeout(timer);
  }
}
