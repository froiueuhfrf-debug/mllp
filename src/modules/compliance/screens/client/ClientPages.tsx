import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, Outlet, useLocation, useNavigate } from '@/modules/compliance/nav';
import { AnimatePresence, motion } from 'framer-motion';
import { Building2, CheckCircle2, ClipboardList, FilePlus2, Hourglass, Landmark, PartyPopper, Search, Send, ShieldCheck, Sparkles, Wallet } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { readSmallFile } from '../../lib/files';
import { DocRow, FileSlot } from '../../components/Docs';
import { DynamicForm } from '../../components/DynamicForm';
import { Avatar, Empty, Field, PageHead, Pill, Progress, Spinner, Stat, Tabs, useData, useToast } from '../../components/ui';
import { ASSIGN_LABEL, ASSIGN_TONE, FIRM_LABEL, FIRM_TONE, progressOf } from '../../lib/workflow';
import { daysLeft, fmtDate, inr } from '../../lib/util';
import type { Firm, Service } from '../../lib/types';

function useClientData() {
  const { user } = useAuth();
  return useData(async () => {
    const firm = await api.myFirm(user!.id);
    if (!firm) return { firm: null, assignments: [], invoices: [], renewals: [] };
    const [all, invoices, renewals] = await Promise.all([api.assignments(), api.invoices(), api.allRenewals()]);
    return { firm, assignments: all.filter((a) => a.firm_id === firm.id), invoices, renewals: renewals.filter((r) => r.firm_id === firm.id) };
  }, [user?.id], 8000);
}

/** Wraps every client page: the onboarding form is mandatory until it has been submitted. */
export function ClientGate() {
  const { user } = useAuth();
  const loc = useLocation();
  const { data, loading } = useData(() => api.myFirm(user!.id), [user?.id, loc.pathname], 8000);
  if (loading && data === null) return <Spinner />;
  const needs = !data || data.status === 'draft' || data.status === 'declined';
  if (needs && !loc.pathname.endsWith('/onboarding') && !loc.pathname.endsWith('/notifications')) return <Navigate to="/compliance/onboarding" replace />;
  return <Outlet />;
}

/* ------------------------------------------------------------------ Dashboard */
export function ClientHome() {
  const { user } = useAuth();
  const { data, loading } = useClientData();
  if (loading && !data) return <Spinner />;
  const { firm, assignments, invoices, renewals } = data!;
  if (!firm) return null;
  const open = assignments.filter((a) => a.status !== 'completed');
  const due = invoices.filter((i) => assignments.some((a) => a.id === i.assignment_id) && i.status !== 'paid');
  const soon = renewals.filter((r) => r.status === 'active' && daysLeft(r.due_date) <= 30);
  return (
    <div>
      <PageHead title={`Hello, ${user!.full_name.split(' ')[0]}`} sub={firm.company_name} actions={<Pill tone={FIRM_TONE[firm.status]} pulse={firm.status !== 'active'}>{firm.status === 'allotted' ? 'Finding your CA' : FIRM_LABEL[firm.status]}</Pill>} />
      {firm.status === 'active' ? (
        <>
          <motion.div className="card" style={{ marginBottom: 18, background: 'linear-gradient(135deg, rgba(79,209,161,.14), rgba(255,255,255,.02))', borderColor: 'rgba(79,209,161,.4)' }} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <div className="row between wrap"><div className="row"><PartyPopper color="#4fd1a1" /><div><b>A nearby CA is allotted to you.</b><div className="small muted">Their details stay confidential. You can request any service now.</div></div></div>
              <Link to="/compliance/requests?new=1" className="btn btn-primary"><FilePlus2 size={16} /> Request a service</Link></div>
          </motion.div>
          <div className="g4" style={{ marginBottom: 18 }}>
            <Stat label="Open requests" value={open.length} icon={<ClipboardList size={20} color="#86c5fa" />} glow="rgba(134,197,250,.3)" />
            <Stat label="Completed" value={assignments.length - open.length} icon={<CheckCircle2 size={20} color="#4fd1a1" />} glow="rgba(79,209,161,.3)" />
            <Stat label="Invoices to pay" value={due.length} icon={<Wallet size={20} color="#fd9976" />} glow="rgba(253,153,118,.3)" />
            <Stat label="Renewals in 30 days" value={soon.length} icon={<Hourglass size={20} color="#ff9ead" />} glow="rgba(255,122,107,.3)" />
          </div>
          <div className="g2" style={{ gridTemplateColumns: 'minmax(0,1.5fr) minmax(0,1fr)', alignItems: 'start' }}>
            <div className="card col"><h3>Active requests</h3>
              {open.map((a) => (
                <Link key={a.id} to={'/compliance/request/' + a.id} className="card hover col" style={{ gap: 8, padding: 14 }}>
                  <div className="row between"><b>{a.title}</b><Pill tone={ASSIGN_TONE[a.status]}>{ASSIGN_LABEL[a.status]}</Pill></div>
                  <Progress value={progressOf(a)} /><div className="tiny dim">{a.ref} · due {fmtDate(a.due_date)}</div>
                </Link>))}
              {!open.length && <p className="muted small">No open requests. Start one with the button above.</p>}
            </div>
            <div className="card col"><h3>Upcoming renewals</h3>
              {soon.map((r) => <div key={r.id} className="row between small"><span>{r.type}</span><Pill tone={daysLeft(r.due_date) < 8 ? 'warn' : 'info'}>{fmtDate(r.due_date)}</Pill></div>)}
              {!soon.length && <p className="muted small">Nothing due in the next 30 days.</p>}
              <p className="hint">You get an alert a month before each renewal so payment is ready.</p>
            </div>
          </div>
        </>
      ) : (
        <div className="card col" style={{ alignItems: 'center', textAlign: 'center', padding: 40, gap: 14 }}>
          <motion.div animate={{ rotate: [0, 10, -10, 0], scale: [1, 1.08, 1] }} transition={{ repeat: Infinity, duration: 3.2 }}><Hourglass size={44} color="#fd9976" /></motion.div>
          <h2>{firm.status === 'allotted' ? 'A CA is reviewing your firm' : 'We are finding the right CA for you'}</h2>
          <p className="muted" style={{ maxWidth: 520 }}>Our team picks a nearby CA based on your location, services and company details. You will get a notification as soon as one accepts, and your service request form opens.</p>
          <div style={{ width: 'min(360px,100%)' }}><Progress value={firm.status === 'allotted' ? 66 : 33} /></div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Onboarding (mandatory first-login form) */
const TYPES = ['Proprietorship', 'Partnership firm', 'LLP', 'Private limited company', 'Public limited company', 'One person company', 'Trust or society', 'Not registered yet'];
const BASIC_DOCS = ['PAN card of the company or promoter', 'Business address proof', 'Incorporation or registration certificate', 'Promoter ID proof'];

export function ClientOnboarding() {
  const { user } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const { data: existing, loading, reload } = useData(async () => {
    const f = await api.myFirm(user!.id);
    const c = f ? await api.contact(f.id) : null;
    const docs = f ? await api.documents({ firm_id: f.id }) : [];
    return { f, c, docs: docs.filter((d) => d.category === 'Onboarding') };
  }, [user?.id]);
  const [v, setV] = useState<Partial<Firm>>({});
  const [phone, setPhone] = useState(user!.phone ?? '');
  const [email, setEmail] = useState(user!.email);
  const [files, setFiles] = useState<Record<string, File>>({});
  const [logoMsg, setLogoMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  useEffect(() => { if (existing?.f) { setV(existing.f); setPhone(existing.c?.phone ?? phone); setEmail(existing.c?.email ?? email); } /* eslint-disable-next-line */ }, [existing?.f?.id]);
  const set = (k: keyof Firm) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setV({ ...v, [k]: e.target.value });

  const head = [v.founder_name, v.ceo_name, v.director_name].some((x) => x?.trim());
  const missing = useMemo(() => {
    const m: string[] = [];
    if (!v.company_name?.trim()) m.push('company name');
    if (!head) m.push('founder, CEO or director name');
    if (!v.description?.trim()) m.push('short description');
    if (!v.offerings?.trim()) m.push('what you serve');
    if (!v.expectations?.trim()) m.push('what you expect');
    if (!v.requested_service?.trim()) m.push('service you need');
    if (!v.city?.trim() || !v.state?.trim()) m.push('city and state');
    if (!v.pan?.trim()) m.push('PAN');
    if (!phone.trim()) m.push('phone');
    return m;
  }, [v, head, phone]);

  if (loading && !existing) return <Spinner />;
  const locked = existing?.f && (existing.f.status === 'submitted' || existing.f.status === 'allotted' || existing.f.status === 'active');

  async function pickLogo(f: File | null) {
    if (!f) return;
    const data = await readSmallFile(f);
    if (!data) { setLogoMsg('Please choose a logo under 350 KB.'); return; }
    setLogoMsg(''); setV((x) => ({ ...x, logo_path: data }));
  }
  async function save(submit: boolean) {
    setBusy(true);
    try {
      const payload: Partial<Firm> = {
        company_name: v.company_name?.trim() ?? '', logo_path: v.logo_path ?? null, founder_name: v.founder_name?.trim() || null, ceo_name: v.ceo_name?.trim() || null, director_name: v.director_name?.trim() || null,
        company_type: v.company_type ?? null, industry: v.industry ?? null, description: v.description ?? null, offerings: v.offerings ?? null, expectations: v.expectations ?? null,
        requested_service: v.requested_service ?? null, address: v.address ?? null, city: v.city?.trim() ?? null, state: v.state?.trim() ?? null, pincode: v.pincode ?? null,
        pan: v.pan?.toUpperCase() ?? null, gstin: v.gstin?.toUpperCase() || null, cin: v.cin?.toUpperCase() || null,
      };
      let firm = await api.saveFirm(user!, existing?.f ?? null, payload, { phone, email });
      for (const [label, f] of Object.entries(files)) await api.addDocument(user!, firm.id, f, { category: 'Onboarding', kind: 'client' }).catch(() => null);
      setFiles({});
      if (submit) { firm = await api.submitFirm(firm); setSent(true); toast('Request sent to our team'); setTimeout(() => nav('/compliance'), 2200); }
      else toast('Draft saved');
      await reload();
    } catch (e) { toast((e as Error).message, 'bad'); } finally { setBusy(false); }
  }

  if (sent) return (
    <div className="card col" style={{ alignItems: 'center', textAlign: 'center', padding: 48, gap: 12 }}>
      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 200 }}><CheckCircle2 size={64} color="#4fd1a1" /></motion.div>
      <h2>Request sent</h2><p className="muted">Our team will allot a nearby CA. We will notify you here.</p>
    </div>
  );

  return (
    <div>
      <PageHead title="Tell us about your company" sub="This one-time form helps us allot the right CA near you. Fields marked * are required." actions={existing?.f && <Pill tone={FIRM_TONE[existing.f.status]}>{FIRM_LABEL[existing.f.status]}</Pill>} />
      {existing?.f?.status === 'declined' && <div className="card" style={{ marginBottom: 18, borderColor: 'rgba(255,107,107,.4)' }}><b>Changes needed:</b> <span className="muted">{existing.f.allot_note}</span></div>}
      {locked && <div className="card" style={{ marginBottom: 18 }}><b>Submitted.</b> <span className="muted">Your details are locked while we allot a CA.</span></div>}
      <fieldset disabled={!!locked || busy} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }} className="col">
        <motion.div className="card col" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
          <h3>Company</h3>
          <div className="row wrap" style={{ gap: 16, alignItems: 'flex-start' }}>
            <div className="col" style={{ alignItems: 'center', gap: 8 }}>
              <Avatar src={v.logo_path} name={v.company_name || 'Logo'} size={88} />
              <label className="btn btn-ghost btn-sm" style={{ cursor: 'pointer' }}>Upload logo<input type="file" accept="image/*" hidden onChange={(e) => void pickLogo(e.target.files?.[0] ?? null)} aria-label="Company logo" /></label>
              {logoMsg && <span className="err">{logoMsg}</span>}
            </div>
            <div className="grow g2" style={{ minWidth: 280 }}>
              <Field label="Company name *"><input className="input" value={v.company_name ?? ''} onChange={set('company_name')} /></Field>
              <Field label="Type of business"><select className="select" value={v.company_type ?? ''} onChange={set('company_type')}><option value="">Select</option>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
              <Field label="Industry"><input className="input" value={v.industry ?? ''} onChange={set('industry')} placeholder="For example, food processing" /></Field>
              <Field label="PAN *"><input className="input" value={v.pan ?? ''} onChange={set('pan')} maxLength={10} /></Field>
              <Field label="GSTIN (if any)"><input className="input" value={v.gstin ?? ''} onChange={set('gstin')} maxLength={15} /></Field>
              <Field label="CIN or LLPIN (if any)"><input className="input" value={v.cin ?? ''} onChange={set('cin')} maxLength={21} /></Field>
            </div>
          </div>
        </motion.div>

        <div className="card col">
          <h3>People</h3>
          <p className="hint">Give at least one of founder, CEO or director.{!head && <span className="err"> One is required.</span>}</p>
          <div className="g3">
            <Field label="Founder name"><input className="input" value={v.founder_name ?? ''} onChange={set('founder_name')} /></Field>
            <Field label="CEO name"><input className="input" value={v.ceo_name ?? ''} onChange={set('ceo_name')} /></Field>
            <Field label="Director name"><input className="input" value={v.director_name ?? ''} onChange={set('director_name')} /></Field>
          </div>
          <div className="g2">
            <Field label="Phone *" hint="Only the platform sees this. Your CA never does."><input className="input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
            <Field label="Email *"><input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          </div>
        </div>

        <div className="card col">
          <h3>Location</h3>
          <Field label="Business address"><input className="input" value={v.address ?? ''} onChange={set('address')} /></Field>
          <div className="g3">
            <Field label="City *"><input className="input" value={v.city ?? ''} onChange={set('city')} /></Field>
            <Field label="State *"><input className="input" value={v.state ?? ''} onChange={set('state')} /></Field>
            <Field label="Pincode"><input className="input" value={v.pincode ?? ''} onChange={set('pincode')} maxLength={6} /></Field>
          </div>
        </div>

        <div className="card col">
          <h3>About the company</h3>
          <Field label="Short description *"><textarea className="textarea" value={v.description ?? ''} onChange={set('description')} placeholder="What does your company do?" /></Field>
          <Field label="What do you serve? *" hint="Products, services and customers"><textarea className="textarea" value={v.offerings ?? ''} onChange={set('offerings')} /></Field>
          <Field label="What do you expect from this platform? *"><textarea className="textarea" value={v.expectations ?? ''} onChange={set('expectations')} /></Field>
          <Field label="Which service do you need first? *"><select className="select" value={v.requested_service ?? ''} onChange={set('requested_service')}><option value="">Select</option>
            {api.categories().map((c) => <optgroup key={c} label={c}>{api.services().filter((s) => s.category === c).map((s) => <option key={s.id}>{s.name}</option>)}</optgroup>)}</select></Field>
        </div>

        <div className="card col">
          <h3>Basic documents</h3>
          <p className="hint">Upload what you have now. Your CA gets access only after accepting your firm.</p>
          {existing?.docs.map((d) => <DocRow key={d.id} d={d} />)}
          {!locked && BASIC_DOCS.map((l) => <FileSlot key={l} label={l} file={files[l]} onPick={(f) => setFiles((x) => { const n = { ...x }; if (f) n[l] = f; else delete n[l]; return n; })} />)}
        </div>
      </fieldset>
      {!locked && (
        <div className="card row between wrap" style={{ marginTop: 18, position: 'sticky', bottom: 12, zIndex: 5 }}>
          <span className="small muted">{missing.length ? `Still needed: ${missing.join(', ')}` : 'Everything required is filled in.'}</span>
          <div className="row"><button className="btn btn-ghost" disabled={busy || !v.company_name?.trim() || !head} onClick={() => save(false)}>Save draft</button>
            <button className="btn btn-primary btn-lg" disabled={busy || missing.length > 0} onClick={() => save(true)}><Send size={17} /> Request allotment of a CA</button></div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Requests + new service form */
export function ClientRequests() {
  const { user } = useAuth();
  const loc = useLocation();
  const { data, loading, reload } = useClientData();
  const [adding, setAdding] = useState(new URLSearchParams(loc.search).get('new') === '1');
  const [tab, setTab] = useState<'open' | 'done'>('open');
  if (loading && !data) return <Spinner />;
  const { firm, assignments, invoices } = data!;
  if (!firm) return null;
  if (firm.status !== 'active') return <div><PageHead title="Requests" /><div className="card"><Empty icon={<Hourglass />} title="Service requests open once a CA is allotted" text="We will notify you the moment a nearby CA accepts your firm." /></div></div>;
  if (adding) return <NewServiceRequest firm={firm} onDone={() => { setAdding(false); void reload(); }} onCancel={() => setAdding(false)} />;
  const rows = assignments.filter((a) => (tab === 'open' ? a.status !== 'completed' : a.status === 'completed'));
  void user;
  return (
    <div>
      <PageHead title="Requests" sub="Track every service, deadline and invoice." actions={<button className="btn btn-primary" onClick={() => setAdding(true)}><FilePlus2 size={16} /> New service request</button>} />
      <div style={{ marginBottom: 14 }}><Tabs value={tab} onChange={setTab} items={[['open', 'In progress'], ['done', 'Completed']]} id="creq" /></div>
      <div className="col" style={{ gap: 12 }}>
        <AnimatePresence mode="popLayout">
          {rows.map((a, i) => {
            const inv = invoices.find((x) => x.assignment_id === a.id);
            return (
              <motion.div key={a.id} layout initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <Link to={'/compliance/request/' + a.id} className="card hover col" style={{ gap: 10 }}>
                  <div className="row between wrap"><div><b style={{ fontSize: 16 }}>{a.title}</b><div className="tiny dim">{a.ref} · due {fmtDate(a.due_date)}</div></div>
                    <div className="row">{inv && inv.status !== 'paid' && <Pill tone="warn">Pay {inr(inv.total)}</Pill>}<Pill tone={ASSIGN_TONE[a.status]} pulse={a.status === 'review'}>{ASSIGN_LABEL[a.status]}</Pill></div></div>
                  <Progress value={progressOf(a)} />
                </Link>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {!rows.length && <div className="card"><Empty icon={<ClipboardList />} title={tab === 'open' ? 'No requests in progress' : 'Nothing completed yet'} action={tab === 'open' ? <button className="btn btn-primary" onClick={() => setAdding(true)}>Request a service</button> : undefined} /></div>}
      </div>
    </div>
  );
}

function NewServiceRequest({ firm, onDone, onCancel }: { firm: Firm; onDone: () => void; onCancel: () => void }) {
  const { user } = useAuth();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [svc, setSvc] = useState<Service | null>(() => api.services().find((s) => s.name === firm.requested_service) ?? null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<Record<string, File>>({});
  const [busy, setBusy] = useState(false);
  const list = api.services().filter((s) => !q || (s.name + s.category).toLowerCase().includes(q.toLowerCase()));
  const cats = [...new Set(list.map((s) => s.category))];
  const missing = svc ? svc.form_fields.filter((f) => f.required && (f.type === 'file' ? !files[f.label] : !answers[f.key]?.trim())) : [];

  async function submit() {
    if (!svc) return;
    setBusy(true);
    try { const a = await api.createAssignment(user!, firm, svc, answers, files); toast(`Request ${a.ref} sent to your CA`); onDone(); }
    catch (e) { toast((e as Error).message, 'bad'); } finally { setBusy(false); }
  }
  return (
    <div>
      <PageHead title="New service request" sub="Choose a service. The form below changes to match it." actions={<button className="btn btn-ghost" onClick={onCancel}>Cancel</button>} />
      <div className="card col" style={{ marginBottom: 18 }}>
        <Field label={`Service (${api.services().length} available)`}>
          <select className="select" value={svc?.id ?? ''} onChange={(e) => { setSvc(api.service(e.target.value) ?? null); setAnswers({}); setFiles({}); }}>
            <option value="">Select a service</option>
            {cats.map((c) => <optgroup key={c} label={c}>{list.filter((s) => s.category === c).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</optgroup>)}
          </select>
        </Field>
        <div style={{ position: 'relative' }}><Search size={16} style={{ position: 'absolute', left: 12, top: 13, color: 'var(--dim)' }} /><input className="input" style={{ paddingLeft: 36 }} placeholder="Search services" aria-label="Search services" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      <AnimatePresence mode="wait">
        {svc && (
          <motion.div key={svc.id} className="col" style={{ gap: 18 }} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <div className="card row between wrap"><div><h3 style={{ margin: 0 }}>{svc.name}</h3><p className="small muted" style={{ margin: '4px 0 0' }}>{svc.description}</p></div>
              <div className="row"><Pill tone="info">{inr(svc.base_fee)} + GST</Pill><Pill>{svc.sla_days} days</Pill></div></div>
            <div className="card"><DynamicForm fields={svc.form_fields} answers={answers} files={files} onAnswer={(k, v) => setAnswers((x) => ({ ...x, [k]: v }))}
              onFile={(l, f) => setFiles((x) => { const n = { ...x }; if (f) n[l] = f; else delete n[l]; return n; })} /></div>
            <div className="card row between wrap" style={{ position: 'sticky', bottom: 12, zIndex: 5 }}>
              <span className="small muted">{missing.length ? `Required: ${missing.slice(0, 3).map((f) => f.label).join(', ')}${missing.length > 3 ? ` and ${missing.length - 3} more` : ''}` : 'Ready to send to your CA.'}</span>
              <button className="btn btn-primary btn-lg" disabled={busy || missing.length > 0} onClick={submit}><Send size={17} /> Submit request</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {!svc && <div className="card"><Empty icon={<Sparkles />} title="Pick a service to begin" text="Each service has its own form and document list." /></div>}
    </div>
  );
}

/* ------------------------------------------------------------------ Profile */
export function ClientProfile() {
  const { user } = useAuth();
  const { data, loading } = useData(async () => { const f = await api.myFirm(user!.id); return { f, c: f ? await api.contact(f.id) : null }; }, [user?.id]);
  if (loading && !data) return <Spinner />;
  const f = data?.f;
  const rows: [string, string | null | undefined][] = f ? [
    ['Company', f.company_name], ['Type', f.company_type], ['Industry', f.industry], ['Founder', f.founder_name], ['CEO', f.ceo_name], ['Director', f.director_name],
    ['PAN', f.pan], ['GSTIN', f.gstin], ['CIN / LLPIN', f.cin], ['Address', [f.address, f.city, f.state, f.pincode].filter(Boolean).join(', ')], ['Phone', data?.c?.phone], ['Email', data?.c?.email],
    ['About', f.description], ['What you serve', f.offerings], ['Expectations', f.expectations],
  ] : [];
  return (
    <div>
      <PageHead title="Profile" sub="Details you gave during onboarding." actions={f && <Pill tone={FIRM_TONE[f.status]}>{FIRM_LABEL[f.status]}</Pill>} />
      {f && (
        <div className="card col" style={{ gap: 10 }}>
          <div className="row"><Avatar src={f.logo_path} name={f.company_name} size={64} /><div><h2 style={{ margin: 0 }}>{f.company_name}</h2><div className="small muted">{user!.full_name}</div></div></div>
          {rows.filter(([, v]) => v).map(([k, v]) => <div key={k} className="row wrap" style={{ alignItems: 'flex-start', borderBottom: '1px solid rgba(255,255,255,.05)', paddingBottom: 6 }}><span className="small muted" style={{ width: 160 }}>{k}</span><span className="grow small">{v}</span></div>)}
          <p className="hint"><ShieldCheck size={13} style={{ verticalAlign: -2 }} /> Your phone and email are never shown to your CA.</p>
          <p className="hint"><Landmark size={13} style={{ verticalAlign: -2 }} /> <Building2 size={13} style={{ verticalAlign: -2 }} /> To change locked details, message the platform team in any request chat.</p>
        </div>
      )}
    </div>
  );
}
