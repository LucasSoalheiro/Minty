/** Formats an integer amount in cents as BRL (UI text stays in English). */
export const money = (cents: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'BRL' }).format(cents / 100);

/**
 * Parses what the user typed ("12", "12.5", "12,50", "1.234,56", "1,234.56") into cents.
 * Returns null when it isn't a positive number.
 */
export function parseMoney(input: string): number | null {
  const clean = input.replace(/[^\d.,]/g, '');
  if (!clean) return null;
  const lastSep = Math.max(clean.lastIndexOf('.'), clean.lastIndexOf(','));
  const hasDecimals = lastSep !== -1 && clean.length - lastSep - 1 <= 2;
  const intPart = (hasDecimals ? clean.slice(0, lastSep) : clean).replace(/[.,]/g, '');
  const decPart = hasDecimals ? clean.slice(lastSep + 1).padEnd(2, '0') : '00';
  const cents = Number(intPart || '0') * 100 + Number(decPart);
  return Number.isFinite(cents) && cents > 0 ? cents : null;
}

const STATUS_LABEL: Record<string, string> = { DONE: 'Completed', PENDING: 'Pending', CANCELLED: 'Cancelled' };
export const statusLabel = (status: string) => STATUS_LABEL[status] ?? status;

/** "Today, 09:42", "Yesterday, 18:20" or "Sep 12, 14:10". */
export function formatDate(iso: string): string {
  const date = new Date(iso);
  const time = new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }).format(date);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return `Today, ${time}`;
  if (date.toDateString() === yesterday.toDateString()) return `Yesterday, ${time}`;
  const day = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(date);
  return `${day}, ${time}`;
}

export function initials(name: string | null | undefined): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || 'M';
}

export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
