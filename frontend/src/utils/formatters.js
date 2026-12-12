/**
 * Utility functions for formatting currencies, numbers, and dates
 */

/**
 * Formats monetary amounts cleanly:
 * - Drops noisy ".00" for whole numbers (e.g. 34011 -> "34,011")
 * - Always pads fractional piasters to 2 digits (e.g. 3565.2 -> "3,565.20")
 * @param {number|string} amount
 * @returns {string}
 */
export function formatMoney(amount) {
  const num = Number(amount) || 0;
  const rounded = Math.round(num * 100) / 100;
  const digits = Number.isInteger(rounded) ? 0 : 2;
  return rounded.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

/**
 * Splits a monetary amount into integer pounds and optional 2-digit piasters
 * so KPI cards can render pounds prominently and piasters subtly (e.g. 3,565 + .20).
 * @param {number|string} amount
 * @returns {{ integer: string, fraction: string | null }}
 */
export function splitMoneyParts(amount) {
  const num = Number(amount) || 0;
  const rounded = Math.round(num * 100) / 100;
  const intPart = Math.trunc(rounded);
  const cents = Math.round(Math.abs(rounded - intPart) * 100);

  return {
    integer: intPart.toLocaleString('en-US'),
    fraction: cents > 0 ? String(cents).padStart(2, '0') : null,
  };
}

/**
 * Formats a numeric amount to Egyptian Pounds string
 * @param {number|string} amount
 * @param {boolean} includeDecimals
 * @returns {string}
 */
export function formatCurrency(amount, includeDecimals = false) {
  const num = Number(amount) || 0;
  if (includeDecimals) {
    return `${num.toFixed(2)} ج.م`;
  }
  return `${num.toLocaleString('ar-EG')} ج.م`;
}

/**
 * Formats an ISO date string to a human-readable Arabic localized date
 * @param {string|Date} dateInput
 * @returns {string}
 */
export function formatDate(dateInput) {
  if (!dateInput) return '';
  try {
    const date = new Date(dateInput);
    if (isNaN(date.getTime())) return '';
    return date.toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return '';
  }
}
