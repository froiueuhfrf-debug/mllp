import type { Renewal } from './types';
import { daysLeft } from './util';

export type Urgency = 'overdue' | 'critical' | 'soon' | 'ok';
export function urgency(days: number): Urgency {
  return days < 0 ? 'overdue' : days <= 7 ? 'critical' : days <= 30 ? 'soon' : 'ok';
}
export const URGENCY_LABEL: Record<Urgency, string> = {
  overdue: 'Overdue', critical: 'Due this week', soon: 'Due within 30 days', ok: 'On track',
};
export function dueText(days: number) {
  if (days < 0) return `Overdue by ${-days} day${days === -1 ? '' : 's'}`;
  if (days === 0) return 'Due today';
  return `Due in ${days} day${days === 1 ? '' : 's'}`;
}
export const RENEWAL_TYPES = [
  'GST annual return (GSTR-9)', 'GST monthly return', 'Income tax return', 'TDS return', 'ROC annual filing (AOC-4 / MGT-7)',
  'LLP Form 8 and 11', 'Director KYC (DIR-3 KYC)', 'Digital signature (DSC) expiry', 'Trade licence renewal',
  'MSME / Udyam update', 'Professional tax', 'Advance tax instalment', 'Audit completion', 'Retainership renewal',
];
export const ALERT_CHOICES = [60, 30, 15, 7, 3, 1];

/** Active firms, most urgent first. */
export const activeFirms = (rs: Renewal[]) =>
  rs.filter((r) => r.status === 'active').sort((a, b) => daysLeft(a.due_date) - daysLeft(b.due_date));

/** Does an alert fire today for this renewal? Same rule as the database function. */
export const alertDueToday = (r: Renewal) => {
  const d = daysLeft(r.due_date);
  return r.status === 'active' && (d < 0 || r.alert_days.includes(d));
};
