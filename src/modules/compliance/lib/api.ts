// Live payments and AI extraction need the original backend; in this app the demo paths are used.
const createOrder = async (_: { data: { invoice_id: string } }): Promise<any> => ({ error: 'Online payments are not set up' });
const extractWithAI = async (_: { data: { assignment_id: string } }): Promise<any> => ({ error: 'AI extraction is not set up' });
import { store } from './store';
import { isDemo, supabase } from './supabase';
import staticServices from '../data/services.json';
import { DEFAULT_AGENTS } from './demoData';
import { demoExtract } from './extract';
import { confidentialReason, PRIVACY_MESSAGE } from './privacy';
import { readSmallFile } from './files';
import { addDays, addPeriod, daysLeft, priceQuote, todayISO } from './util';
import { alertDueToday } from './renewals';
import type {
  AgentFlags, Assignment, AssignStatus, DocumentRow, EventRow, Firm, FirmContact, Invoice, Message, Notification, Payout,
  Profile, Renewal, Service, Vendor, VendorStatus,
} from './types';

let SERVICES: Service[] = staticServices as Service[];
const one = async <T,>(table: string, where: Record<string, string>) => (await store.select<T>(table, where))[0] ?? null;
const now = () => new Date().toISOString();

// ------------------------------------------------------------------ notifications and events
async function notify(userId: string | undefined | null, title: string, body: string, link?: string | undefined, kind = 'info', dedupe_key?: string) {
  if (!isDemo || !userId) return; // with Supabase the database triggers write these
  await store.insert('notifications', { user_id: userId, title, body, kind, link: link ?? null, read: false, dedupe_key: dedupe_key ?? null });
}
async function notifyAdmins(title: string, body: string, link?: string) {
  if (!isDemo) return;
  for (const a of await store.select<Profile>('profiles', { role: 'admin' })) await notify(a.id, title, body, link, 'admin');
}
async function logEvent(assignmentId: string, actor: string, note: string, kind = 'status') {
  if (!isDemo) return;
  await store.insert('events', { assignment_id: assignmentId, actor_name: actor, kind, note });
}
const vendorUser = async (vendorId?: string | null) => (vendorId ? (await one<Vendor>('vendors', { id: vendorId }))?.user_id : null);

// ------------------------------------------------------------------ Razorpay (browser side)
declare global { interface Window { Razorpay?: any | undefined } }
function loadRazorpay() {
  return new Promise<void>((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(); s.onerror = () => reject(new Error('Could not load Razorpay checkout'));
    document.head.appendChild(s);
  });
}

export const api = {
  // ---------------------------------------------------------------- catalogue
  services: () => SERVICES,
  service: (id: string) => SERVICES.find((s) => s.id === id),
  categories: () => Array.from(new Set(SERVICES.map((s) => s.category))),
  async refreshServices() {
    try { const rows = await store.select<Service>('services'); if (rows.length) SERVICES = rows.sort((a, b) => a.id.localeCompare(b.id)); } catch { /* keep bundled catalogue */ }
    return SERVICES;
  },
  async updateService(id: string, patch: Partial<Service>) {
    const s = await store.update<Service>('services', id, patch); await api.refreshServices(); return s;
  },
  profiles: () => store.select<Profile>('profiles'),

  // ---------------------------------------------------------------- settings
  async commissionPct(): Promise<number> {
    const rows = await store.select<any>('settings');
    return Number(rows.find((r) => r.key === 'commission_pct')?.value ?? 15);
  },
  async setSetting(key: string, value: unknown) {
    if (isDemo) {
      const rows = await store.select<any>('settings', { key });
      if (rows[0]) await store.update('settings', rows[0].id, { value }); else await store.insert('settings', { id: key, key, value });
    } else {
      const { error } = await supabase!.from('settings').upsert({ key, value });
      if (error) throw new Error(error.message);
    }
  },
  setCommission: (pct: number) => api.setSetting('commission_pct', pct),
  async agents(): Promise<AgentFlags> {
    const rows = await store.select<any>('settings');
    return { ...DEFAULT_AGENTS, ...(rows.find((r) => r.key === 'agents')?.value ?? {}) };
  },
  setAgents: (a: AgentFlags) => api.setSetting('agents', a),

  // ---------------------------------------------------------------- firms (client onboarding and allotment)
  firms: () => store.select<Firm>('firms', {}, { col: 'created_at', asc: false }),
  myFirm: (clientId: string) => one<Firm>('firms', { client_id: clientId }),
  async contact(firmId: string) { return (await store.select<FirmContact>('firm_contacts', { firm_id: firmId }))[0] ?? null; },
  async saveFirm(user: Profile, existing: Firm | null, data: Partial<Firm>, contact: { phone: string; email: string }) {
    const firm = existing
      ? await store.update<Firm>('firms', existing.id, data)
      : await store.insert<Firm>('firms', { ...(data as Firm), client_id: user.id, status: 'draft' });
    if (isDemo) {
      const c = await api.contact(firm.id);
      if (c?.id) await store.update('firm_contacts', c.id, contact); else await store.insert('firm_contacts', { firm_id: firm.id, ...contact });
    } else {
      const { error } = await supabase!.from('firm_contacts').upsert({ firm_id: firm.id, ...contact });
      if (error) throw new Error(error.message);
    }
    return firm;
  },
  async submitFirm(firm: Firm) {
    const f = await store.update<Firm>('firms', firm.id, { status: 'submitted', submitted_at: now(), allot_note: null });
    await notifyAdmins('New firm request: ' + f.company_name, `${f.city ?? ''} · ${f.requested_service ?? ''}`, '/app/admin/clients');
    return f;
  },
  async allot(firm: Firm, vendorId: string, note: string) {
    const f = await store.update<Firm>('firms', firm.id, { status: 'allotted', vendor_id: vendorId, allot_note: note || null, allotted_at: now() });
    await notify(await vendorUser(vendorId), 'New onboarding request: ' + firm.company_name, 'Review the firm and accept it if you can serve it.', '/app/vendor/onboarding', 'onboarding');
    return f;
  },
  async vendorRespond(firm: Firm, accept: boolean, note = '') {
    if (accept) {
      const f = await store.update<Firm>('firms', firm.id, { status: 'active', accepted_at: now() });
      await notify(firm.client_id, 'You have been allotted a nearby CA', 'Your CA details stay confidential. Your service request form is now active.', '/compliance/requests', 'allotment');
      await notifyAdmins('A CA accepted ' + firm.company_name, 'The firm is now active.', '/app/admin/clients');
      return f;
    }
    const f = await store.update<Firm>('firms', firm.id, { status: 'submitted', vendor_id: null, allot_note: note || null });
    await notifyAdmins('A CA declined ' + firm.company_name, note || 'Please allot another CA.', '/app/admin/clients');
    return f;
  },
  async adminDecline(firm: Firm, note: string) {
    const f = await store.update<Firm>('firms', firm.id, { status: 'declined', allot_note: note });
    await notify(firm.client_id, 'Your request needs changes', note, '/compliance/onboarding');
    return f;
  },

  // ---------------------------------------------------------------- documents
  documents: (where: { firm_id?: string | undefined; assignment_id?: string | undefined }) => store.select<DocumentRow>('documents', where, { col: 'created_at', asc: true }),
  async addDocument(user: Profile, firmId: string, file: File, opts: { assignment_id?: string | null | undefined; category: string; kind?: 'client' | 'deliverable' | undefined }) {
    let path: string | null = null; let data: string | null = null;
    if (isDemo) data = await readSmallFile(file);
    else {
      path = `${firmId}/${Date.now()}-${file.name.replace(/[^\w.\-]+/g, '_')}`;
      const { error } = await supabase!.storage.from('documents').upload(path, file);
      if (error) throw new Error(error.message);
    }
    return store.insert<DocumentRow>('documents', {
      firm_id: firmId, assignment_id: opts.assignment_id ?? null, category: opts.category, name: file.name, path,
      ...(isDemo ? { data } : {}), kind: opts.kind ?? 'client', uploaded_by: user.id,
    });
  },
  /** Returns something saveFile can write: a Blob, or text for demo placeholders. */
  async fetchDocument(d: DocumentRow): Promise<string | Blob> {
    if (isDemo) {
      if (d.data) { const { dataUrlToBlob } = await import('./files'); return dataUrlToBlob(d.data); }
      return `Sample file: ${d.name}\n\nDemo mode does not keep the real contents of seeded sample documents.\nFiles you upload in this demo are kept in your browser and download normally.`;
    }
    const { data, error } = await supabase!.storage.from('documents').download(d.path!);
    if (error || !data) throw new Error(error?.message ?? 'Could not download the file');
    return data;
  },

  // ---------------------------------------------------------------- assignments (service requests)
  assignments: () => store.select<Assignment>('assignments', {}, { col: 'created_at', asc: false }),
  assignment: (id: string) => one<Assignment>('assignments', { id }),
  events: (id: string) => store.select<EventRow>('events', { assignment_id: id }, { col: 'created_at', asc: true }),
  invoice: (assignmentId: string) => one<Invoice>('invoices', { assignment_id: assignmentId }),
  invoices: () => store.select<Invoice>('invoices', {}, { col: 'created_at', asc: false }),
  payouts: () => store.select<Payout>('payouts', {}, { col: 'created_at', asc: false }),

  async createAssignment(user: Profile, firm: Firm, svc: Service, answers: Record<string, string>, files: Record<string, File>) {
    let a: Assignment;
    if (isDemo) {
      const all = await store.select<Assignment>('assignments');
      const max = Math.max(2000, ...all.map((x) => parseInt(x.ref.replace(/\D/g, ''), 10) || 0));
      a = await store.insert<Assignment>('assignments', {
        ref: 'SR-' + (max + 1), firm_id: firm.id, client_id: firm.client_id, vendor_id: firm.vendor_id ?? null, service_id: svc.id, title: svc.name, answers,
        status: 'submitted', checklist: svc.steps.map((label) => ({ label, done: false, done_at: null })), ai: null, quote_amount: svc.base_fee,
        due_date: addDays(todayISO(), svc.sla_days), completed_at: null,
      });
      const pct = await api.commissionPct(); const q = priceQuote(svc.base_fee, pct);
      await store.insert('invoices', { assignment_id: a.id, amount: q.amount, gst_amount: q.gst, total: q.total, commission_pct: pct, status: 'sent', payment_ref: null, paid_at: null });
      if (firm.vendor_id) {
        await store.insert('payouts', { vendor_id: firm.vendor_id, assignment_id: a.id, amount: q.vendor, commission: q.commission, status: 'held', released_at: null });
        const v = await one<Vendor>('vendors', { id: firm.vendor_id });
        if (v) { await store.update('vendors', v.id, { active_tasks: v.active_tasks + 1 }); await notify(v.user_id, 'New service assignment: ' + svc.name, `${firm.company_name} · ${a.ref}`, '/compliance/request/' + a.id, 'assignment'); }
      }
      await logEvent(a.id, 'Client', 'Service request submitted');
      await notifyAdmins('New service request ' + a.ref, svc.name, '/compliance/request/' + a.id);
    } else {
      a = await store.insert<Assignment>('assignments', { firm_id: firm.id, client_id: user.id, service_id: svc.id, title: svc.name, answers });
    }
    for (const [label, f] of Object.entries(files)) await api.addDocument(user, firm.id, f, { assignment_id: a.id, category: label, kind: 'client' });
    return a;
  },

  async toggleStep(user: Profile, a: Assignment, index: number, done: boolean) {
    const checklist = a.checklist.map((c, i) => (i === index ? { ...c, done, done_at: done ? now() : null } : c));
    const patch: Partial<Assignment> = { checklist };
    if (isDemo && a.status === 'submitted' && checklist.some((c) => c.done)) patch.status = 'in_progress';
    const upd = await store.update<Assignment>('assignments', a.id, patch);
    if (isDemo && done) {
      await logEvent(a.id, 'Your CA', 'Step completed: ' + a.checklist[index]?.label, 'step');
      await notify(a.client_id, `${a.ref}: step completed`, a.checklist[index]?.label ?? '', '/compliance/request/' + a.id, 'progress');
    }
    return upd;
  },
  async submitQC(user: Profile, a: Assignment) {
    if (isDemo) {
      if (a.checklist.some((c) => !c.done)) throw new Error('Tick every step first');
      if (!(await api.documents({ assignment_id: a.id })).some((d) => d.kind === 'deliverable')) throw new Error('Upload the output first');
    }
    const upd = await store.update<Assignment>('assignments', a.id, { status: 'qc' as AssignStatus });
    await logEvent(a.id, user.full_name, 'Status: quality check');
    await notifyAdmins(a.ref + ' is ready for quality check', a.title, '/compliance/request/' + a.id);
    return upd;
  },
  async qcDecision(admin: Profile, a: Assignment, ok: boolean, note = '') {
    const upd = await store.update<Assignment>('assignments', a.id, { status: ok ? 'review' : 'in_progress' });
    await logEvent(a.id, admin.full_name, ok ? 'Status: review (quality approved)' : 'Sent back by quality check' + (note ? ': ' + note : ''));
    if (ok) await notify(a.client_id, a.ref + ': your work is ready', 'Please review and approve it.', '/compliance/request/' + a.id, 'progress');
    else await notify(await vendorUser(a.vendor_id), a.ref + ' sent back by quality check', note || 'Please fix and resubmit.', '/compliance/request/' + a.id, 'assignment');
    return upd;
  },
  async approveWork(user: Profile, a: Assignment) {
    const upd = await store.update<Assignment>('assignments', a.id, { status: 'completed', completed_at: now() });
    if (isDemo) {
      await logEvent(a.id, user.full_name, 'Status: completed');
      const v = a.vendor_id ? await one<Vendor>('vendors', { id: a.vendor_id }) : null;
      if (v) {
        await store.update('vendors', v.id, { active_tasks: Math.max(0, v.active_tasks - 1), completed_tasks: v.completed_tasks + 1 });
        await notify(v.user_id, a.ref + ' approved by client', a.title, '/compliance/request/' + a.id, 'assignment');
      }
      if ((await api.invoice(a.id))?.status === 'paid') { const p = await one<Payout>('payouts', { assignment_id: a.id }); if (p) await store.update('payouts', p.id, { status: 'released', released_at: now() }); }
      const s = api.service(a.service_id); const firm = await one<Firm>('firms', { id: a.firm_id });
      if (s?.renewable && v && firm) {
        await store.insert('firm_renewals', {
          vendor_id: v.id, firm_id: firm.id, assignment_id: a.id, firm_name: firm.company_name, contact_name: firm.founder_name, contact_phone: null, contact_email: null,
          type: s.name, due_date: addPeriod(todayISO(), s.renewable), period: s.renewable, fee: s.base_fee, status: 'active', alert_days: [30, 15, 7, 1], last_renewed: todayISO(), notes: 'Created when the work was approved.',
        });
      }
    }
    return upd;
  },
  async reprice(admin: Profile, a: Assignment, inv: Invoice, amount: number) {
    const pct = inv.commission_pct; const q = priceQuote(amount, pct);
    await store.update('invoices', inv.id, { amount: q.amount, gst_amount: q.gst, total: q.total });
    const p = await one<Payout>('payouts', { assignment_id: a.id });
    if (p) await store.update('payouts', p.id, { amount: q.vendor, commission: q.commission });
    return store.update<Assignment>('assignments', a.id, { quote_amount: amount });
  },

  /** Client pays. Demo: instant. Supabase: Razorpay checkout, then the webhook records it. */
  async payInvoice(user: Profile, a: Assignment, inv: Invoice): Promise<'paid' | 'processing'> {
    if (isDemo) {
      await store.update('invoices', inv.id, { status: 'paid', payment_ref: 'pay_demo_' + Date.now().toString(36), paid_at: now() });
      await logEvent(a.id, user.full_name, 'Invoice paid', 'payment');
      if (a.status === 'completed') { const p = await one<Payout>('payouts', { assignment_id: a.id }); if (p) await store.update('payouts', p.id, { status: 'released', released_at: now() }); }
      await notifyAdmins('Payment received for ' + a.ref, a.title, '/compliance/request/' + a.id);
      return 'paid';
    }
    const data = await createOrder({ data: { invoice_id: inv.id } });
    if ('error' in data) throw new Error(data.error);
    await loadRazorpay();
    return new Promise((resolve, reject) => {
      const rz = new window.Razorpay({
        key: data.key_id, amount: data.amount, currency: data.currency, order_id: data.order_id, name: 'Manager Compliance', description: a.title,
        theme: { color: '#E0524D' }, prefill: { name: user.full_name, email: user.email, contact: user.phone ?? '' },
        handler: () => resolve('processing'), modal: { ondismiss: () => reject(new Error('Payment was cancelled')) },
      });
      rz.open();
    });
  },

  // ---------------------------------------------------------------- chat (client and CA never share personal contacts)
  messages: (assignmentId: string) => store.select<Message>('messages', { assignment_id: assignmentId }, { col: 'created_at', asc: true }),
  async sendMessage(user: Profile, a: Assignment, body: string) {
    const text = body.trim();
    if (!text) return;
    if (user.role !== 'admin') {
      const why = confidentialReason(text);
      if (why) throw new Error(PRIVACY_MESSAGE(why));
    }
    try { await store.insert('messages', { assignment_id: a.id, sender_id: user.id, sender_role: user.role, body: text }); }
    catch (e) { throw new Error(/Personal contact/i.test((e as Error).message) ? PRIVACY_MESSAGE('personal contact details and ID numbers') : (e as Error).message); }
    if (isDemo) {
      if (user.role !== 'client') await notify(a.client_id, 'New message on ' + a.ref, text.slice(0, 80), '/compliance/request/' + a.id, 'message');
      if (user.role !== 'vendor') await notify(await vendorUser(a.vendor_id), 'New message on ' + a.ref, text.slice(0, 80), '/compliance/request/' + a.id, 'message');
    }
  },

  // ---------------------------------------------------------------- AI extraction agent
  async extract(a: Assignment, firm: Firm) {
    if (!isDemo) {
      const res = await extractWithAI({ data: { assignment_id: a.id } });
      if ('error' in res) throw new Error(res.error);
      return;
    }
    const svc = api.service(a.service_id)!;
    const docs = await api.documents({ assignment_id: a.id });
    await store.update('assignments', a.id, { ai: demoExtract(svc, firm, a, docs) });
  },

  // ---------------------------------------------------------------- vendors
  vendors: () => store.select<Vendor>('vendors', {}, { col: 'created_at', asc: false }),
  myVendor: (userId: string) => one<Vendor>('vendors', { user_id: userId }),
  async saveVendor(user: Profile, existing: Vendor | null, data: Partial<Vendor>) {
    if (existing) return store.update<Vendor>('vendors', existing.id, data);
    return store.insert<Vendor>('vendors', {
      user_id: user.id, status: 'draft', rating: 4.5, active_tasks: 0, completed_tasks: 0, listing_valid_until: addDays(todayISO(), 365),
      categories: [], service_areas: [], experience_years: 0, firm_name: '', owner_name: user.full_name, ...data,
    });
  },
  async setVendorStatus(vendor: Vendor, status: VendorStatus) {
    const v = await store.update<Vendor>('vendors', vendor.id, { status });
    await notify(vendor.user_id, status === 'approved' ? 'Your profile is approved' : 'Your profile was not approved',
      status === 'approved' ? 'You can now be allotted client firms.' : 'Please contact the platform admin.', '/app/vendor/profile', 'vendor');
    return v;
  },
  extendListing: (v: Vendor) => store.update<Vendor>('vendors', v.id, { listing_valid_until: addDays(v.listing_valid_until, 365) }),

  // ---------------------------------------------------------------- renewals (active firms)
  renewals: (vendorId: string) => store.select<Renewal>('firm_renewals', { vendor_id: vendorId }, { col: 'due_date', asc: true }),
  allRenewals: () => store.select<Renewal>('firm_renewals', {}, { col: 'due_date', asc: true }),
  addRenewal: (vendorId: string, r: Partial<Renewal>) =>
    store.insert<Renewal>('firm_renewals', { status: 'active', alert_days: [30, 15, 7, 1], period: 'annual', fee: 0, notes: '', ...r, vendor_id: vendorId }),
  updateRenewal: (id: string, patch: Partial<Renewal>) => store.update<Renewal>('firm_renewals', id, patch),
  deleteRenewal: (id: string) => store.remove('firm_renewals', id),
  markRenewed: (r: Renewal) => store.update<Renewal>('firm_renewals', r.id, { last_renewed: todayISO(), due_date: addPeriod(r.due_date, r.period) }),
  /** Demo only. With Supabase the daily send-alerts job creates these, for the CA and for the client. */
  async syncRenewalAlerts(vendor: Vendor) {
    if (!isDemo) return;
    const existing = await store.select<Notification>('notifications');
    const keys = new Set(existing.map((n) => n.dedupe_key));
    for (const r of await api.renewals(vendor.id)) {
      if (!alertDueToday(r)) continue;
      const d = daysLeft(r.due_date);
      const key = `renewal:${r.id}:${r.due_date}:${d < 0 ? 'overdue-' + todayISO() : d}`;
      if (keys.has(key)) continue;
      const when = d < 0 ? `Overdue by ${-d} day(s): ` : d === 0 ? 'Due today: ' : `Due in ${d} day(s): `;
      const title = `${when}${r.type} for ${r.firm_name}`;
      await notify(vendor.user_id, title, `Deadline ${r.due_date}`, '/app/vendor/renewals', 'renewal', key);
      const firm = r.firm_id ? await one<Firm>('firms', { id: r.firm_id }) : null;
      if (firm) await notify(firm.client_id, 'Renewal ' + title.charAt(0).toLowerCase() + title.slice(1), 'Please arrange payment so your CA can renew it on time.', '/compliance/requests', 'renewal', 'c-' + key);
    }
  },

  // ---------------------------------------------------------------- notifications (cleared once viewed)
  notifications: (userId: string) => store.select<Notification>('notifications', { user_id: userId }, { col: 'created_at', asc: false }),
  clearNotification: (id: string) => store.remove('notifications', id),
  async clearAll(ids: string[]) { for (const id of ids) await store.remove('notifications', id); },
};
