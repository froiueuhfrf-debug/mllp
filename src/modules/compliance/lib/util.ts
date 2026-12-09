import type { RenewalPeriod } from './types';

export const cn = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');
export const uid = () =>
  (globalThis.crypto?.randomUUID?.() ?? 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36));
export const inr = (n: number | null | undefined) =>
  '₹' + Math.round(Number(n ?? 0)).toLocaleString('en-IN');
export const isoDate = (d: Date) => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
};
export const todayISO = () => isoDate(new Date());
export const addDays = (iso: string, n: number) => {
  const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); return isoDate(d);
};
export const fmtDate = (iso?: string | null) =>
  iso ? new Date(iso.length === 10 ? iso + 'T00:00:00' : iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
export const daysLeft = (iso: string) =>
  Math.round((new Date(iso + 'T00:00:00').getTime() - new Date(todayISO() + 'T00:00:00').getTime()) / 86400000);
export function addPeriod(iso: string, p: RenewalPeriod) {
  const d = new Date(iso + 'T00:00:00');
  d.setMonth(d.getMonth() + (p === 'monthly' ? 1 : p === 'quarterly' ? 3 : 12));
  return isoDate(d);
}
export function timeAgo(iso: string) {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return Math.round(s / 60) + ' min ago';
  if (s < 86400) return Math.round(s / 3600) + ' h ago';
  return Math.round(s / 86400) + ' d ago';
}
export const GST_RATE = 0.18;
export function priceQuote(amount: number, commissionPct: number) {
  const gst = Math.round(amount * GST_RATE);
  const commission = Math.round((amount * commissionPct) / 100);
  return { amount, gst, total: amount + gst, commission, vendor: amount - commission };
}
