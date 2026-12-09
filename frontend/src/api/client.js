import { handleBrowserDemoApi } from './browserDemoApi';

const API_BASE = import.meta.env.VITE_API_BASE || '';

const CURRENCY_RATES = {
  BDT: { symbol: '৳', rate: 1 },
  USD: { symbol: '$', rate: 1 / 119.5 },
  GBP: { symbol: '£', rate: 1 / 151.0 },
  EUR: { symbol: '€', rate: 1 / 129.0 }
};

export function isStaticPagesMode() {
  if (import.meta.env.VITE_STATIC_DEMO === 'true') return true;
  if (typeof window !== 'undefined') {
    return window.location.hostname.endsWith('.github.io');
  }
  return false;
}

export function resolveImageUrl(path) {
  if (!path) return '';
  if (isStaticPagesMode() && path.startsWith('/images/')) {
    return `./public${path}`;
  }
  return path;
}

export function formatBdt(amount) {
  return `৳ ${Number(amount || 0).toLocaleString('en-BD')}`;
}

export function formatReferencePrice(bdt, currencyCode) {
  if (!currencyCode || currencyCode === 'BDT') {
    const usd = Math.round(Number(bdt || 0) * CURRENCY_RATES.USD.rate);
    return `≈ $${usd.toLocaleString('en-US')} USD ref.`;
  }
  const meta = CURRENCY_RATES[currencyCode] || CURRENCY_RATES.USD;
  const converted = Math.round(Number(bdt || 0) * meta.rate);
  return `≈ ${meta.symbol}${converted.toLocaleString('en-US')} ${currencyCode} ref.`;
}

export async function apiFetch(path, options = {}) {
  if (isStaticPagesMode()) {
    return handleBrowserDemoApi(path, options);
  }

  const token = window.localStorage.getItem('heritage_sid');
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'X-Session-Token': token } : {}),
      ...(options.headers || {})
    },
    ...options
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return handleBrowserDemoApi(path, options);
  }

  const data = await res.json().catch(() => ({}));
  if (data && data.sessionToken) {
    window.localStorage.setItem('heritage_sid', data.sessionToken);
  }
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}
