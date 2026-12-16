const wholeEuros = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0
});

const eurosWithCents = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

export function formatPrice(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return '€0';

  // Round to cents first so values like 145.5 are shown as €145.50.
  const rounded = Math.round((amount + Number.EPSILON) * 100) / 100;
  const formatted = Number.isInteger(rounded)
    ? wholeEuros.format(rounded)
    : eurosWithCents.format(rounded);

  return '€' + formatted;
}

/** SQLite timestamps are UTC ("YYYY-MM-DD HH:MM:SS") without a timezone marker. */
export function parseDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;

  const text = String(value);
  const hasZone = /(?:[zZ]|[+-]\d\d:?\d\d)$/.test(text);
  const date = new Date(hasZone ? text : text.replace(' ', 'T') + 'Z');

  return Number.isNaN(date.getTime()) ? null : date;
}

export function timeAgo(value) {
  const date = parseDate(value);
  if (!date) return '';

  const diffMs = date.getTime() - Date.now();
  const future = diffMs > 0;
  const seconds = Math.max(1, Math.floor(Math.abs(diffMs) / 1000));

  if (seconds < 60) return future ? 'in a moment' : 'just now';

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return future ? `in ${minutes}m` : `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return future ? `in ${hours}h` : `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return future ? `in ${days}d` : `${days}d ago`;

  const now = new Date();
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric'
  });
}

export function formatDate(value, options = {}) {
  const date = parseDate(value);
  if (!date) return '';

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    ...options
  });
}

export function formatTime(value) {
  const date = parseDate(value);
  if (!date) return '';

  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit'
  });
}

export function dayKey(value) {
  const date = parseDate(value);
  return date ? `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}` : '';
}

export function dayLabel(value) {
  const date = parseDate(value);
  if (!date) return '';

  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';

  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: date.getFullYear() === today.getFullYear() ? undefined : 'numeric'
  });
}

export function initials(name = '') {
  const letters = String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() || '')
    .join('');

  return letters || '?';
}

/** Only allow internal redirect targets after login / register. */
export function safeRedirect(target, fallback = '/') {
  if (!target || typeof target !== 'string') return fallback;
  if (!target.startsWith('/') || target.startsWith('//')) return fallback;
  return target;
}
