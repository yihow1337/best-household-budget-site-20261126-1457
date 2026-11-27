// Display of figures. Amounts are whole cents everywhere in the workbook, so no sum ever drifts; these helpers are
// the only place they become text, in the currency the household picked in Settings.

import { workbook } from './store.js';

const formatters = new Map();

function formatterFor(code, options) {
  const key = `${code}:${JSON.stringify(options)}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: code, ...options });
    formatters.set(key, formatter);
  }
  return formatter;
}

function currencyCode() {
  return workbook().household.currency;
}

/** "$1,284.50" — the full figure, for tables, forms and totals. */
export function money(cents, code = currencyCode()) {
  return formatterFor(code, {}).format(cents / 100);
}

/** "$1,285" — rounded, for big headline numbers. */
export function roundMoney(cents, code = currencyCode()) {
  return formatterFor(code, { maximumFractionDigits: 0 }).format(Math.round(cents / 100));
}

/** "$1.3k" — for chart axes and small chips, where room is short. */
export function tightMoney(cents, code = currencyCode()) {
  const units = Math.abs(cents) / 100;
  if (units >= 1000) return formatterFor(code, { maximumFractionDigits: units >= 10000 ? 0 : 1, notation: 'compact' }).format(cents / 100);
  return formatterFor(code, { maximumFractionDigits: 0 }).format(cents / 100);
}

/** "+$420" / "−$36.20": income and spending read apart at a glance. */
export function signedMoney(cents) {
  return `${cents < 0 ? '−' : '+'}${money(Math.abs(cents))}`;
}

export function percent(part, whole, digits = 0) {
  if (!whole) return '0%';
  return `${((part / whole) * 100).toFixed(digits)}%`;
}

export function share(part, whole) {
  if (!whole) return 0;
  return Math.max(0, Math.min(1, part / whole));
}

export function plural(count, one, many) {
  return `${count} ${count === 1 ? one : many}`;
}
