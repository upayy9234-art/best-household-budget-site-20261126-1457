// format.js — how Larder Ledger writes money, percentages and dates.
// Whole dollars on purpose: a household budget reads better rounded, and
// the planner inputs keep the exact cents a household types.

const money = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

const moneyExact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function fmtMoney(value) {
  const n = Number(value) || 0;
  return money.format(Math.round(n));
}

export function fmtMoneyExact(value) {
  const n = Number(value) || 0;
  return moneyExact.format(n);
}

export function fmtSignedMoney(value) {
  const n = Number(value) || 0;
  if (n > 0) return `+${money.format(Math.round(n))}`;
  if (n < 0) return `-${money.format(Math.round(Math.abs(n)))}`;
  return money.format(0);
}

export function fmtPct(fraction, digits = 1) {
  const n = Number(fraction) || 0;
  return `${(n * 100).toFixed(digits)}%`;
}

export function fmtMonths(months) {
  if (months === null || months === undefined) return 'no finish date yet';
  if (months === 0) return 'reached';
  if (months === 1) return '1 month';
  if (months < 24) return `${months} months`;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (rest === 0) return `${years} years (${months} months)`;
  return `${years} yr ${rest} mo (${months} months)`;
}

export function finishDateLabel(months, from = new Date()) {
  if (months === null || months === undefined) return 'add a monthly amount to see a date';
  if (months === 0) return 'already there';
  const date = new Date(from.getFullYear(), from.getMonth() + months, 1);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function escapeHtml(text) {
  return String(text ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
