import type { Assignment, AssignStatus, FirmStatus } from './types';
import type { Tone } from '../components/ui';

export const ASSIGN_LABEL: Record<AssignStatus, string> = {
  submitted: 'Submitted', in_progress: 'In progress', qc: 'Quality check', review: 'Ready for your approval', completed: 'Completed',
};
export const ASSIGN_TONE: Record<AssignStatus, Tone> = { submitted: 'muted', in_progress: 'info', qc: 'warn', review: 'brand', completed: 'ok' };
export const FIRM_LABEL: Record<FirmStatus, string> = {
  draft: 'Draft', submitted: 'Waiting for allotment', allotted: 'CA reviewing', active: 'Active', declined: 'Needs changes',
};
export const FIRM_TONE: Record<FirmStatus, Tone> = { draft: 'muted', submitted: 'warn', allotted: 'info', active: 'ok', declined: 'bad' };

export function progressOf(a: Assignment): number {
  const total = Math.max(1, a.checklist.length);
  const done = a.checklist.filter((c) => c.done).length;
  switch (a.status) {
    case 'submitted': return done ? Math.round((done / total) * 70) : 4;
    case 'in_progress': return Math.max(6, Math.round((done / total) * 70));
    case 'qc': return 80;
    case 'review': return 92;
    default: return 100;
  }
}

/** The steps the client sees: submission, each CA step, then review stages. */
export function clientTimeline(a: Assignment) {
  const steps = [
    { label: 'Request submitted', done: true },
    ...a.checklist.map((c) => ({ label: c.label, done: c.done })),
    { label: 'Quality check by the platform', done: a.status === 'review' || a.status === 'completed' },
    { label: 'Your approval', done: a.status === 'completed' },
  ];
  const firstOpen = steps.findIndex((s) => !s.done);
  return steps.map((s, i) => ({ ...s, current: i === firstOpen }));
}
