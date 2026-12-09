import services from '../data/services.json';
import type { Firm, MatchSuggestion, Service, Vendor } from './types';

const SERVICES = services as Service[];
const eq = (a?: string | null | undefined, b?: string | null) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

/** Category the firm first needs, from its requested service (id, name or category). */
export function firmCategory(firm: Firm): string | null {
  const r = firm.requested_service;
  if (!r) return null;
  const s = SERVICES.find((x) => x.id === r || x.name === r);
  if (s) return s.category;
  return SERVICES.find((x) => x.category === r)?.category ?? null;
}

/** Allotment score out of 100: service fit 40, location 25, rating 15, workload 10, experience 10. */
export function suggestVendors(vendors: Vendor[], firm: Firm): MatchSuggestion[] {
  const cat = firmCategory(firm);
  return vendors
    .filter((v) => v.status === 'approved')
    .map((v) => {
      const fits = cat ? v.categories.includes(cat) : v.categories.length > 0;
      const sameCity = eq(v.city, firm.city) || v.service_areas.some((a) => eq(a, firm.city));
      const sameState = eq(v.state, firm.state);
      const loc = sameCity ? 25 : sameState ? 12 : 0;
      const score = (fits ? 40 : 0) + loc + (v.rating / 5) * 15 + Math.max(0, 1 - v.active_tasks / 10) * 10 + (Math.min(v.experience_years, 15) / 15) * 10;
      const reasons = [fits ? 'Covers the requested service' : 'Does not cover the requested service',
        sameCity ? `Serves ${firm.city}` : sameState ? 'Same state, different city' : 'Different state',
        `${v.rating.toFixed(1)} rating`, v.active_tasks <= 3 ? 'Light workload' : v.active_tasks <= 6 ? 'Moderate workload' : 'Busy right now'];
      return { vendor_id: v.id, firm_name: v.firm_name, city: v.city, rating: v.rating, active_tasks: v.active_tasks, completed_tasks: v.completed_tasks, score: Math.round(score * 10) / 10, reasons };
    })
    .sort((a, b) => b.score - a.score);
}
