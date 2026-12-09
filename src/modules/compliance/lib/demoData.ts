import services from '../data/services.json';
import { initialsLogo } from './files';
import { addDays, priceQuote, todayISO } from './util';
import type { AgentFlags, ChecklistItem, Service, Vendor } from './types';

export type Tables = Record<string, any[]>;
export const DEMO_IDS = { client: 'u-client', vendor: 'u-vendor', admin: 'u-admin' } as const;
export const DEFAULT_AGENTS: AgentFlags = { extract: true, allotment: true, qc: true, renewals: true, privacy: true };

const ago = (days: number, hours = 0) => new Date(Date.now() - days * 86400000 - hours * 3600000).toISOString();
const SV = services as Service[];
const sid = (name: string) => SV.find((s) => s.name === name)!.id;
const svc = (id: string) => SV.find((s) => s.id === id)!;

export function buildSeed(): Tables {
  const P = (id: string, email: string, full_name: string, role: string, phone = '') => ({ id, email, full_name, role, phone, created_at: ago(60) });
  const profiles = [
    P('u-client', 'aarav@brightfoods.example', 'Aarav Mehta', 'client', '+91 90000 00001'),
    P('u-client2', 'meera@tuluspices.example', 'Meera Rao', 'client', '+91 90000 00002'),
    P('u-client3', 'ibrahim@karavalimarine.example', 'Ibrahim Khan', 'client', '+91 90000 00003'),
    P('u-client4', 'divya@shenoytextiles.example', 'Divya Shenoy', 'client', '+91 90000 00004'),
    P('u-client5', 'fathima@netravathi.example', 'Dr. Fathima Banu', 'client', '+91 90000 00005'),
    P('u-client6', 'suresh@nandihardware.example', 'Suresh Kamath', 'client', '+91 90000 00006'),
    P('u-vendor', 'rohan@coastalca.example', 'CA Rohan Kulkarni', 'vendor', '+91 90000 00011'),
    P('u-vendor2', 'priya@nairtax.example', 'CA Priya Nair', 'vendor', '+91 90000 00012'),
    P('u-vendor3', 'sandeep@hegdecs.example', 'CS Sandeep Hegde', 'vendor', '+91 90000 00013'),
    P('u-vendor4', 'farah@khanlegal.example', 'Adv. Farah Khan', 'vendor', '+91 90000 00014'),
    P('u-admin', 'admin@managercompliance.example', 'Platform Admin', 'admin'),
  ];

  const A = 'Accounting & bookkeeping', G = 'GST registration & returns', T = 'Income tax & TDS', C = 'Company & LLP registration',
    TM = 'Trademark & brand', R = 'ROC compliance', L = 'Legal documentation', V = 'Valuation & advisory';
  const vendors = [
    { id: 'v-1', user_id: 'u-vendor', firm_name: 'Coastal Compliance Associates', owner_name: 'CA Rohan Kulkarni', membership_no: 'M-204511', pan: 'AAAPK1234A', gstin: '29AAAPK1234A1Z5', city: 'Mangalore', state: 'Karnataka', service_areas: ['Mangalore', 'Udupi', 'Puttur'], categories: [A, G, T, R, TM, C], bio: 'Practising CA for 14 years. GST, company filings and trademarks for small businesses on the Karavali coast.', experience_years: 14, status: 'approved', rating: 4.8, active_tasks: 5, completed_tasks: 46, bank_account_last4: '4821', bank_ifsc: 'HDFC0000123', listing_valid_until: addDays(todayISO(), 41) },
    { id: 'v-2', user_id: 'u-vendor2', firm_name: 'Nair Tax Chambers', owner_name: 'CA Priya Nair', membership_no: 'M-198733', pan: 'AAAPN5678B', city: 'Bengaluru', state: 'Karnataka', service_areas: ['Bengaluru', 'Mysuru'], categories: [G, T, A], bio: 'Income tax and GST specialist for salaried people and startups.', experience_years: 9, status: 'approved', rating: 4.6, active_tasks: 5, completed_tasks: 31, bank_account_last4: '7710', bank_ifsc: 'ICIC0000456', listing_valid_until: addDays(todayISO(), 200) },
    { id: 'v-3', user_id: 'u-vendor3', firm_name: 'Hegde and Co. Company Secretaries', owner_name: 'CS Sandeep Hegde', membership_no: 'F-9921', pan: 'AAAPH9012C', city: 'Udupi', state: 'Karnataka', service_areas: ['Udupi', 'Mangalore', 'Kundapur'], categories: [C, R, L, TM], bio: 'Company secretary for incorporations, ROC compliance and agreements.', experience_years: 18, status: 'approved', rating: 4.7, active_tasks: 2, completed_tasks: 58, bank_account_last4: '1096', bank_ifsc: 'SBIN0000789', listing_valid_until: addDays(todayISO(), 120) },
    { id: 'v-4', user_id: 'u-vendor4', firm_name: 'Khan Legal Advisors', owner_name: 'Adv. Farah Khan', membership_no: 'KAR/1523/2014', city: 'Mysuru', state: 'Karnataka', service_areas: ['Mysuru'], categories: [L, V], bio: 'Advocate handling agreements, notices and valuation support.', experience_years: 11, status: 'pending', rating: 4.5, active_tasks: 0, completed_tasks: 0, bank_account_last4: '3350', bank_ifsc: 'KARB0000321', listing_valid_until: addDays(todayISO(), 365) },
  ].map((v) => ({ ...v, created_at: ago(40) })) as Vendor[];

  type F = { id: string; client: string; name: string; founder: string; ceo?: string | undefined; type: string; industry: string; desc: string; offer: string; expect: string; req: string; addr: string; city: string; pin: string; pan: string; gstin?: string | undefined; cin?: string | undefined; status: string; vendor?: string | undefined; color: string; age: number };
  const fdefs: F[] = [
    { id: 'f-1', client: 'u-client', name: 'Bright Foods Pvt Ltd', founder: 'Aarav Mehta', ceo: 'Aarav Mehta', type: 'Private limited company', industry: 'Food processing', desc: 'Packaged coastal snacks sold across Karnataka and Kerala.', offer: 'Banana chips, cashew snacks and spice mixes for retail chains.', expect: 'A reliable CA for monthly GST, ROC and annual filings without office visits.', req: 'Annual ROC filing (AOC-4 and MGT-7)', addr: '12, Industrial Estate, Baikampady', city: 'Mangalore', pin: '575011', pan: 'AABCB1234F', gstin: '29AABCB1234F1Z2', cin: 'U15490KA2019PTC123456', status: 'active', vendor: 'v-1', color: '#e0524d', age: 55 },
    { id: 'f-2', client: 'u-client3', name: 'Karavali Marine Foods', founder: 'Ibrahim Khan', type: 'Partnership firm', industry: 'Seafood export', desc: 'Frozen seafood processing and export to the Gulf.', offer: 'Frozen prawns and fish fillets.', expect: 'GST registration, a trademark for our brand and ongoing compliance support.', req: 'GST registration', addr: 'Fisheries Road, Bunder', city: 'Mangalore', pin: '575001', pan: 'AAFFK5678H', status: 'active', vendor: 'v-1', color: '#3c63c9', age: 30 },
    { id: 'f-3', client: 'u-client2', name: 'Tulu Spices LLP', founder: 'Meera Rao', ceo: 'Ravi Shetty', type: 'LLP', industry: 'Spices', desc: 'Whole and ground spices from the Western Ghats.', offer: 'Pepper, cardamom and masala blends.', expect: 'Annual LLP filings and tax returns handled on time.', req: 'LLP annual filing (Form 8 and 11)', addr: 'Market Street', city: 'Udupi', pin: '576101', pan: 'AAHFT9012J', status: 'active', vendor: 'v-1', color: '#2f9e75', age: 25 },
    { id: 'f-4', client: 'u-client4', name: 'Sahyadri Textiles', founder: 'Divya Shenoy', type: 'Proprietorship', industry: 'Textiles and handloom', desc: 'Handloom sarees and home linen made by local weavers.', offer: 'Handloom sarees, stoles and bed linen.', expect: 'Convert into a private limited company and register the brand.', req: 'Private limited company registration', addr: 'Weavers Colony, Kaup', city: 'Udupi', pin: '574106', pan: 'ABCPS3456K', status: 'submitted', color: '#c0762c', age: 1 },
    { id: 'f-5', client: 'u-client5', name: 'Netravathi Clinics', founder: 'Dr. Fathima Banu', type: 'Private limited company', industry: 'Healthcare', desc: 'Two neighbourhood clinics offering family medicine and diagnostics.', offer: 'Outpatient care and lab tests.', expect: 'Bookkeeping, TDS and professional tax compliance.', req: 'Monthly bookkeeping', addr: 'Kankanady Main Road', city: 'Mangalore', pin: '575002', pan: 'AABCN7890L', status: 'allotted', vendor: 'v-1', color: '#7a4fc9', age: 2 },
    { id: 'f-6', client: 'u-client6', name: 'Nandi Hardware', founder: 'Suresh Kamath', type: 'Proprietorship', industry: 'Retail', desc: 'Hardware and building material shop with two staff.', offer: 'Tools, paint and plumbing supplies.', expect: 'GST returns and trademark for our shop name.', req: 'GST registration', addr: 'Chickpet', city: 'Bengaluru', pin: '560053', pan: 'ABCPK6543M', status: 'submitted', color: '#d1a21f', age: 0 },
  ];
  const firms = fdefs.map((f) => ({
    id: f.id, client_id: f.client, company_name: f.name, logo_path: initialsLogo(f.name, f.color), founder_name: f.founder, ceo_name: f.ceo ?? null, director_name: null,
    company_type: f.type, industry: f.industry, description: f.desc, offerings: f.offer, expectations: f.expect, requested_service: f.req, address: f.addr, city: f.city, state: 'Karnataka',
    pincode: f.pin, pan: f.pan, gstin: f.gstin ?? null, cin: f.cin ?? null, status: f.status, vendor_id: f.vendor ?? null, allot_note: null,
    submitted_at: ago(f.age), allotted_at: f.vendor ? ago(f.age) : null, accepted_at: f.status === 'active' ? ago(f.age) : null, created_at: ago(f.age + 1),
  }));
  const firm_contacts = fdefs.map((f) => ({ id: 'fc-' + f.id, firm_id: f.id, phone: profiles.find((p) => p.id === f.client)!.phone, email: profiles.find((p) => p.id === f.client)!.email }));

  const documents: any[] = [];
  const doc = (id: string, firm: string, name: string, category: string, kind = 'client', assignment: string | null = null, by = 'u-client', age = 5) =>
    documents.push({ id, firm_id: firm, assignment_id: assignment, category, name, path: null, data: null, kind, uploaded_by: by, created_at: ago(age) });
  for (const f of fdefs) {
    doc(`od-${f.id}-1`, f.id, 'PAN card of promoter.pdf', 'Onboarding', 'client', null, f.client, f.age);
    doc(`od-${f.id}-2`, f.id, 'Business address proof.pdf', 'Onboarding', 'client', null, f.client, f.age);
    if (f.type !== 'Proprietorship') doc(`od-${f.id}-3`, f.id, 'Incorporation or registration certificate.pdf', 'Onboarding', 'client', null, f.client, f.age);
  }

  // ---- assignments (service requests) ----
  const pct = 15;
  type AD = { n: number; firm: string; svcName: string; status: string; done: number; answers: Record<string, string>; paid?: boolean | undefined; age: number; docs: string[]; deliverable?: string | undefined };
  const adefs: AD[] = [
    { n: 2001, firm: 'f-1', svcName: 'Annual ROC filing (AOC-4 and MGT-7)', status: 'in_progress', done: 3, answers: { cin: 'U15490KA2019PTC123456', fy: '2025-26', agm: 'Yes', audit: 'Yes' }, age: 6, docs: ['Audited financials 2025-26.pdf', 'AGM minutes.pdf', 'Director list.pdf'] },
    { n: 2002, firm: 'f-1', svcName: 'Company ITR filing', status: 'completed', done: 99, answers: { pan: 'AABCB1234F', ay: '2025-26', income: 'Business or profession', income_amt: '4850000', regime: 'New' }, paid: true, age: 40, docs: ['Audited financials.pdf', 'Form 26AS.pdf'], deliverable: 'ITR-6 acknowledgement.pdf' },
    { n: 2003, firm: 'f-2', svcName: 'GST registration', status: 'qc', done: 99, answers: { activity: 'Manufacturing', turnover: '12000000', premises: 'Rented', signatory: 'Ibrahim Khan', products: 'Frozen seafood, HSN 0303' }, paid: true, age: 9, docs: ['PAN of business.pdf', 'Address proof.pdf', 'Bank proof.pdf', 'Owner photo and ID.pdf', 'Rent agreement.pdf'], deliverable: 'GST registration certificate.pdf' },
    { n: 2004, firm: 'f-3', svcName: 'LLP annual filing (Form 8 and 11)', status: 'review', done: 99, answers: { cin: 'AAB-1234', fy: '2025-26', agm: 'Not applicable', audit: 'Yes' }, age: 12, docs: ['Statement of accounts.pdf', 'Partner list.pdf', 'Previous filings.pdf'], deliverable: 'LLP Form 8 and Form 11 acknowledgements.pdf' },
    { n: 2005, firm: 'f-2', svcName: 'Trademark registration', status: 'submitted', done: 0, answers: { brand: 'Karavali Catch', tmclass: 'Food and beverages', applicant: 'Company', used: 'Yes', goods: 'Frozen seafood products' }, age: 1, docs: ['Applicant PAN or ID.pdf', 'Logo file.png', 'Business proof.pdf'] },
    { n: 2006, firm: 'f-1', svcName: 'GSTR-1 and GSTR-3B monthly filing', status: 'in_progress', done: 1, answers: { gstin: '29AABCB1234F1Z2', activity: 'Manufacturing', turnover: '60000000', premises: 'Owned', signatory: 'Aarav Mehta' }, age: 3, docs: ['Sales register.xlsx', 'Purchase register.xlsx'] },
  ];
  const assignments: any[] = [], invoices: any[] = [], payouts: any[] = [], events: any[] = [], messages: any[] = [];
  for (const d of adefs) {
    const s = svc(sid(d.svcName)); const f = fdefs.find((x) => x.id === d.firm)!;
    const id = 'a-' + d.n;
    const nd = d.done >= 99 ? s.steps.length : d.done;
    const checklist: ChecklistItem[] = s.steps.map((label, i) => ({ label, done: i < nd, done_at: i < nd ? ago(Math.max(0, d.age - 1 - i * 0.2)) : null }));
    assignments.push({ id, ref: 'SR-' + d.n, firm_id: d.firm, client_id: f.client, vendor_id: f.vendor, service_id: s.id, title: s.name, answers: d.answers, status: d.status, checklist, ai: null,
      quote_amount: s.base_fee, due_date: addDays(todayISO(), s.sla_days - d.age + 2), created_at: ago(d.age), updated_at: ago(0, 3), completed_at: d.status === 'completed' ? ago(30) : null });
    const q = priceQuote(s.base_fee, pct);
    invoices.push({ id: 'i-' + d.n, assignment_id: id, amount: q.amount, gst_amount: q.gst, total: q.total, commission_pct: pct, status: d.paid ? 'paid' : 'sent', payment_ref: d.paid ? 'pay_demo_' + d.n : null, paid_at: d.paid ? ago(d.age - 1) : null, created_at: ago(d.age) });
    payouts.push({ id: 'p-' + d.n, vendor_id: f.vendor, assignment_id: id, amount: q.vendor, commission: q.commission, status: d.status === 'completed' ? 'paid' : 'held', created_at: ago(d.age), released_at: d.status === 'completed' ? ago(28) : null });
    d.docs.forEach((nm, i) => doc(`ad-${d.n}-${i}`, d.firm, nm, s.checklist[i] ?? 'Document', 'client', id, f.client, d.age));
    if (d.deliverable) doc(`ad-${d.n}-out`, d.firm, d.deliverable, 'Output', 'deliverable', id, 'u-vendor', 1);
    events.push({ id: `e-${d.n}-0`, assignment_id: id, actor_name: 'Client', kind: 'status', note: 'Service request submitted', created_at: ago(d.age) });
    checklist.filter((c) => c.done).forEach((c, i) => events.push({ id: `e-${d.n}-s${i}`, assignment_id: id, actor_name: 'Your CA', kind: 'step', note: 'Step completed: ' + c.label, created_at: c.done_at }));
    if (d.status === 'qc' || d.status === 'review' || d.status === 'completed') events.push({ id: `e-${d.n}-q`, assignment_id: id, actor_name: 'Coastal Compliance Associates', kind: 'status', note: 'Status: quality check', created_at: ago(2) });
    if (d.status === 'review' || d.status === 'completed') events.push({ id: `e-${d.n}-r`, assignment_id: id, actor_name: 'Platform Admin', kind: 'status', note: 'Status: review', created_at: ago(1) });
  }
  const m = (id: string, a: string, role: string, by: string, body: string, age: number) => messages.push({ id, assignment_id: a, sender_id: by, sender_role: role, body, created_at: ago(0, age) });
  m('m1', 'a-2001', 'vendor', 'u-vendor', 'Hello, I have started on the ROC forms. The audited financials are all I need, and they look complete.', 30);
  m('m2', 'a-2001', 'client', 'u-client', 'Great. The AGM was held on 28 September. Do you need the notice as well?', 26);
  m('m3', 'a-2001', 'vendor', 'u-vendor', 'Yes please upload the AGM notice here. I will tick the next step once I have it.', 24);
  m('m4', 'a-2003', 'vendor', 'u-vendor', 'Your GST registration certificate is ready. Quality check is in progress.', 5);

  // ---- renewals for the demo CA ----
  const R0 = (firm: string, type: string, off: number, period: any, fee: number, contact: string, phone: string, firm_id: string | null = null) => ({
    id: 'rn-' + firm.replace(/\W+/g, '').toLowerCase().slice(0, 10) + off, vendor_id: 'v-1', firm_id, assignment_id: null, firm_name: firm, contact_name: contact, contact_phone: phone,
    contact_email: (contact.split(' ')[0] ?? '').toLowerCase().replace(/\W/g, '') + '@example.com', type, due_date: addDays(todayISO(), off), period, fee, status: 'active', alert_days: [30, 15, 7, 1],
    last_renewed: addDays(todayISO(), off - (period === 'annual' ? 365 : period === 'quarterly' ? 91 : 30)), notes: '', created_at: ago(90),
  });
  const firm_renewals = [
    R0('Bright Foods Pvt Ltd', 'GST monthly return', -4, 'monthly', 1200, 'Aarav Mehta', '+91 90000 00001', 'f-1'),
    R0('Tulu Spices LLP', 'LLP Form 8 and 11', 2, 'annual', 4500, 'Meera Rao', '+91 90000 00002', 'f-3'),
    R0('Karavali Marine Foods', 'TDS return', 5, 'quarterly', 1800, 'Ibrahim Khan', '+91 90000 00003', 'f-2'),
    R0('Bright Foods Pvt Ltd', 'ROC annual filing (AOC-4 / MGT-7)', 9, 'annual', 8000, 'Aarav Mehta', '+91 90000 00001', 'f-1'),
    R0('Mangala Hardware', 'GST monthly return', 14, 'monthly', 1200, 'Suresh Kamath', '+91 90000 10005'),
    R0('Karavali Marine Foods', 'Digital signature (DSC) expiry', 29, 'annual', 1500, 'Ibrahim Khan', '+91 90000 00003', 'f-2'),
    R0('Tulu Spices LLP', 'Income tax return', 30, 'annual', 3500, 'Meera Rao', '+91 90000 00002', 'f-3'),
    R0('Ocean Pearl Resorts', 'Trade licence renewal', 45, 'annual', 2500, 'Joseph Pinto', '+91 90000 10008'),
    R0('Bright Foods Pvt Ltd', 'Retainership renewal', 62, 'annual', 24000, 'Aarav Mehta', '+91 90000 00001', 'f-1'),
    R0('Konkan Fisheries Co-op', 'Audit completion', 88, 'annual', 15000, 'Hamsa Kumar', '+91 90000 10010'),
  ];

  const N = (id: string, user: string, title: string, body: string, link: string, kind: string, age: number, read = false) => ({ id, user_id: user, title, body, link, kind, read, dedupe_key: null, created_at: ago(0, age) });
  const notifications = [
    N('n-a1', 'u-admin', 'New firm request: Nandi Hardware', 'Bengaluru · GST registration', '/app/admin/clients', 'admin', 2),
    N('n-a2', 'u-admin', 'New firm request: Sahyadri Textiles', 'Udupi · Private limited company registration', '/app/admin/clients', 'admin', 20),
    N('n-a3', 'u-admin', 'SR-2003 is ready for quality check', 'GST registration', '/compliance/request/a-2003', 'admin', 30),
    N('n-v1', 'u-vendor', 'New onboarding request: Netravathi Clinics', 'Review the firm and accept it if you can serve it.', '/app/vendor/onboarding', 'onboarding', 40),
    N('n-v2', 'u-vendor', 'New service assignment: Trademark registration', 'Karavali Marine Foods · SR-2005', '/compliance/request/a-2005', 'assignment', 24),
    N('n-c1', 'u-client', 'SR-2001: step completed', 'Statutory registers and financials checked', '/compliance/request/a-2001', 'progress', 50),
    N('n-c2', 'u-client', 'New message on SR-2001', 'Yes please upload the AGM notice here…', '/compliance/request/a-2001', 'message', 24),
    N('n-c3', 'u-client2', 'SR-2004: your work is ready', 'Please review and approve it.', '/compliance/request/a-2004', 'progress', 20),
  ];

  const settings = [
    { id: 'commission_pct', key: 'commission_pct', value: pct },
    { id: 'agents', key: 'agents', value: DEFAULT_AGENTS },
  ];
  return { profiles, services: SV, vendors, firms, firm_contacts, documents, assignments, invoices, payouts, events, messages, firm_renewals, notifications, settings };
}
