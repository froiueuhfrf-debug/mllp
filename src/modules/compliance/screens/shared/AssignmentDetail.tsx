import { useState } from 'react';
import { Link, useParams } from '@/modules/compliance/nav';
import { motion } from 'framer-motion';
import { ArrowLeft, BadgeCheck, CheckCircle2, Circle, CreditCard, FileCheck2, Hourglass, ShieldCheck } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { ChatBox } from '../../components/ChatBox';
import { DocRow, UploadButton } from '../../components/Docs';
import { ExtractPanel } from '../../components/ExtractPanel';
import { Empty, Modal, PageHead, Pill, Progress, Spinner, useData, useToast, Field } from '../../components/ui';
import { ASSIGN_LABEL, ASSIGN_TONE, clientTimeline, progressOf } from '../../lib/workflow';
import { fmtDate, inr, timeAgo } from '../../lib/util';
import type { Firm } from '../../lib/types';
import { store } from '../../lib/store';

export default function AssignmentDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [reprice, setReprice] = useState<string | null>(null);
  const [sendBack, setSendBack] = useState<string | null>(null);
  const { data, loading, reload } = useData(async () => {
    const a = await api.assignment(id!);
    if (!a) return null;
    const [docs, inv, events, firm] = await Promise.all([api.documents({ assignment_id: a.id }), api.invoice(a.id), api.events(a.id), store.select<Firm>('firms', { id: a.firm_id })]);
    return { a, docs, inv, events, firm: firm[0] ?? null };
  }, [id], 6000);

  if (loading && !data) return <Spinner />;
  if (!data) return <Empty icon={<ShieldCheck />} title="Request not found" action={<Link className="btn btn-ghost" to="/app">Go back</Link>} />;
  const { a, docs, inv, events, firm } = data;
  const svc = api.service(a.service_id);
  const role = user!.role;
  const back = role === 'client' ? '/app/client/requests' : role === 'vendor' ? '/app/vendor/assignments' : '/app/admin/assignments';
  const outputs = docs.filter((d) => d.kind === 'deliverable');
  const inputs = docs.filter((d) => d.kind === 'client');
  const tl = clientTimeline(a);
  const canTick = role === 'vendor' && (a.status === 'submitted' || a.status === 'in_progress');

  async function run(fn: () => Promise<unknown>, ok: string) {
    setBusy(true);
    try { await fn(); toast(ok); await reload(); } catch (e) { toast((e as Error).message, 'bad'); } finally { setBusy(false); }
  }

  return (
    <div>
      <Link to={back} className="row small muted" style={{ marginBottom: 10, gap: 6 }}><ArrowLeft size={15} /> Back</Link>
      <PageHead title={a.title} sub={`${a.ref}${role !== 'client' && firm ? ' · ' + firm.company_name : ''} · due ${fmtDate(a.due_date)}`}
        actions={<Pill tone={ASSIGN_TONE[a.status]} pulse={a.status !== 'completed'}>{ASSIGN_LABEL[a.status]}</Pill>} />

      <div className="card" style={{ marginBottom: 18 }}>
        <div className="row between small" style={{ marginBottom: 8 }}><span className="muted">Overall progress</span><b>{progressOf(a)}%</b></div>
        <Progress value={progressOf(a)} />
      </div>

      <div className="g2" style={{ gridTemplateColumns: 'minmax(0,1.5fr) minmax(0,1fr)', alignItems: 'start' }}>
        <div className="col" style={{ gap: 18 }}>
          {/* ---------- steps ---------- */}
          <div className="card col" style={{ gap: 4 }}>
            <h3>{role === 'vendor' ? 'Step checklist' : 'Tracking'}</h3>
            {role === 'vendor' || role === 'admin'
              ? a.checklist.map((c, i) => (
                <motion.label key={c.label} className="row" whileHover={{ x: canTick ? 3 : 0 }} style={{ padding: '10px 4px', borderBottom: '1px solid rgba(255,255,255,.06)', cursor: canTick ? 'pointer' : 'default' }}>
                  <input type="checkbox" checked={c.done} disabled={!canTick || busy} onChange={(e) => run(() => api.toggleStep(user!, a, i, e.target.checked), e.target.checked ? 'Step ticked. The client can see it.' : 'Step unticked')} style={{ width: 20, height: 20, accentColor: '#4fd1a1' }} />
                  <span className="grow" style={{ textDecoration: c.done ? 'line-through' : undefined, color: c.done ? 'var(--dim)' : undefined }}>{c.label}</span>
                  {c.done_at && <span className="tiny dim">{timeAgo(c.done_at)}</span>}
                </motion.label>
              ))
              : tl.map((s, i) => (
                <motion.div key={s.label + i} className="row" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }} style={{ padding: '9px 0' }}>
                  {s.done ? <CheckCircle2 size={20} color="#4fd1a1" /> : s.current ? <motion.div animate={{ scale: [1, 1.25, 1] }} transition={{ repeat: Infinity, duration: 1.6 }}><Hourglass size={20} color="#fd9976" /></motion.div> : <Circle size={20} color="#4b5578" />}
                  <span style={{ color: s.done ? 'var(--text)' : s.current ? 'var(--amber)' : 'var(--dim)', fontWeight: s.current ? 600 : 400 }}>{s.label}</span>
                </motion.div>
              ))}
            {role === 'vendor' && (a.status === 'submitted' || a.status === 'in_progress') && (
              <div className="row between wrap" style={{ marginTop: 12 }}>
                <span className="hint">Tick every step, upload the output, then send for quality check.</span>
                <button className="btn btn-primary btn-sm" disabled={busy || a.checklist.some((c) => !c.done) || !outputs.length} onClick={() => run(() => api.submitQC(user!, a), 'Sent for quality check')}>Send for quality check</button>
              </div>
            )}
            {role === 'admin' && a.status === 'qc' && (
              <div className="row wrap" style={{ marginTop: 12 }}>
                <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => run(() => api.qcDecision(user!, a, true), 'Approved. The client can now review it.')}><BadgeCheck size={15} /> Approve quality</button>
                <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => setSendBack('')}>Send back to CA</button>
              </div>
            )}
            {role === 'client' && a.status === 'review' && (
              <div className="row between wrap" style={{ marginTop: 12 }}>
                <span className="small muted">The work passed our quality check. Approve it to close the request.</span>
                <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => run(() => api.approveWork(user!, a), 'Approved. Thank you!')}>Approve work</button>
              </div>
            )}
          </div>

          {/* ---------- AI agent ---------- */}
          {role === 'vendor' && firm && <ExtractPanel a={a} firm={firm} docs={docs} onChange={reload} />}

          {/* ---------- documents ---------- */}
          <div className="card col" style={{ gap: 4 }}>
            <div className="row between wrap"><h3 style={{ margin: 0 }}>{role === 'client' ? 'Your outputs' : 'Output documents'}</h3>
              {role === 'vendor' && a.status !== 'completed' && <UploadButton label="Upload output" busy={busy} onFile={(f) => run(() => api.addDocument(user!, a.firm_id, f, { assignment_id: a.id, category: 'Output', kind: 'deliverable' }), 'Output uploaded. The client can download it.')} />}</div>
            {outputs.map((d) => <DocRow key={d.id} d={d} />)}
            {!outputs.length && <p className="muted small">{role === 'client' ? 'Completion documents and proofs will appear here for download.' : 'No output uploaded yet.'}</p>}
          </div>
          <div className="card col" style={{ gap: 4 }}>
            <div className="row between wrap"><h3 style={{ margin: 0 }}>Uploaded documents</h3>
              {role === 'client' && a.status !== 'completed' && <UploadButton label="Add document" busy={busy} onFile={(f) => run(() => api.addDocument(user!, a.firm_id, f, { assignment_id: a.id, category: 'Extra document', kind: 'client' }), 'Document uploaded')} />}</div>
            {inputs.map((d) => <DocRow key={d.id} d={d} />)}
            {!inputs.length && <p className="muted small">No documents uploaded.</p>}
          </div>

          {/* ---------- answers ---------- */}
          <div className="card col" style={{ gap: 8 }}>
            <h3>Request details</h3>
            {svc?.form_fields.filter((f) => f.type !== 'file').map((f) => (
              <div key={f.key} className="row wrap" style={{ alignItems: 'flex-start', borderBottom: '1px solid rgba(255,255,255,.05)', paddingBottom: 6 }}>
                <span className="small muted" style={{ width: 200 }}>{f.label}</span><span className="grow small" style={{ overflowWrap: 'anywhere' }}>{a.answers[f.key] || <i className="dim">Not provided</i>}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="col" style={{ gap: 18 }}>
          {inv && (
            <div className="card col" style={{ gap: 8 }}>
              <div className="row between"><h3 style={{ margin: 0 }}>Invoice</h3><Pill tone={inv.status === 'paid' ? 'ok' : 'warn'}>{inv.status === 'paid' ? 'Paid' : 'Payment due'}</Pill></div>
              <div className="row between small"><span className="muted">Service fee</span><span>{inr(inv.amount)}</span></div>
              <div className="row between small"><span className="muted">GST 18%</span><span>{inr(inv.gst_amount)}</span></div>
              <div className="row between" style={{ borderTop: '1px solid var(--line)', paddingTop: 8 }}><b>Total</b><b style={{ fontSize: 20 }}>{inr(inv.total)}</b></div>
              {role === 'client' && inv.status !== 'paid' && <button className="btn btn-primary" disabled={busy} onClick={() => run(async () => { const r = await api.payInvoice(user!, a, inv); if (r === 'processing') toast('Payment received. Confirming...'); }, 'Payment successful')}><CreditCard size={16} /> Pay {inr(inv.total)}</button>}
              {inv.status === 'paid' && <p className="tiny dim"><FileCheck2 size={13} style={{ verticalAlign: -2 }} /> Paid {fmtDate(inv.paid_at)}{inv.payment_ref ? ` · ${inv.payment_ref}` : ''}</p>}
              {role === 'admin' && inv.status !== 'paid' && <button className="btn btn-ghost btn-sm" onClick={() => setReprice(String(a.quote_amount ?? inv.amount))}>Change price</button>}
              {role === 'vendor' && <p className="hint">Your payout is released after the client pays and approves the work.</p>}
            </div>
          )}
          <ChatBox a={a} />
          <div className="card col" style={{ gap: 8 }}>
            <h3>Activity</h3>
            {[...events].reverse().slice(0, 10).map((e) => (
              <div key={e.id} className="small"><span className="muted">{timeAgo(e.created_at)}</span> · {e.note}</div>
            ))}
            {!events.length && <p className="muted small">No activity yet.</p>}
          </div>
        </div>
      </div>

      <Modal open={reprice !== null} onClose={() => setReprice(null)} title="Change the service price">
        <form className="col" onSubmit={(e) => { e.preventDefault(); const n = Number(reprice); if (n > 0 && inv) run(async () => { await api.reprice(user!, a, inv, n); setReprice(null); }, 'Price updated'); }}>
          <Field label="Service fee before GST (₹)"><input className="input" type="number" min={1} value={reprice ?? ''} onChange={(e) => setReprice(e.target.value)} /></Field>
          <button className="btn btn-primary" disabled={busy}>Save price</button>
        </form>
      </Modal>
      <Modal open={sendBack !== null} onClose={() => setSendBack(null)} title="Send back to the CA">
        <form className="col" onSubmit={(e) => { e.preventDefault(); run(async () => { await api.qcDecision(user!, a, false, sendBack ?? ''); setSendBack(null); }, 'Sent back'); }}>
          <Field label="What needs fixing?"><textarea className="textarea" required value={sendBack ?? ''} onChange={(e) => setSendBack(e.target.value)} /></Field>
          <button className="btn btn-primary" disabled={busy}>Send back</button>
        </form>
      </Modal>
    </div>
  );
}
