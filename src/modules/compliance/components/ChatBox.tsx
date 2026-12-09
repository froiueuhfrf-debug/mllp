import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Lock, Send } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { confidentialReason, PRIVACY_MESSAGE } from '../lib/privacy';
import { timeAgo } from '../lib/util';
import { useData, useToast } from './ui';
import type { Assignment, Role } from '../lib/types';

const WHO: Record<Role, string> = { client: 'Client', vendor: 'CA', admin: 'Platform' };

export function ChatBox({ a, readOnly }: { a: Assignment; readOnly?: boolean | undefined }) {
  const { user } = useAuth();
  const toast = useToast();
  const { data, reload } = useData(() => api.messages(a.id), [a.id], 5000);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const live = confidentialReason(text);
  useEffect(() => { end.current?.parentElement?.scrollTo({ top: 99999, behavior: 'smooth' }); }, [data?.length]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || live) return;
    setBusy(true);
    try { await api.sendMessage(user!, a, text); setText(''); await reload(); }
    catch (er) { toast((er as Error).message, 'bad'); } finally { setBusy(false); }
  }

  return (
    <div className="card col" style={{ gap: 12 }}>
      <div className="row between wrap">
        <h3 style={{ margin: 0 }}>Workspace chat</h3>
        <span className="pill ok"><Lock size={12} /> Personal details are blocked</span>
      </div>
      <div style={{ maxHeight: 320, minHeight: 120, overflow: 'auto', display: 'flex', flexDirection: 'column', gap: 10, paddingRight: 4 }}>
        <AnimatePresence initial={false}>
          {(data ?? []).map((m) => {
            const mine = m.sender_id === user!.id;
            return (
              <motion.div key={m.id} initial={{ opacity: 0, y: 10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '82%' }}>
                <div className="tiny dim" style={{ textAlign: mine ? 'right' : 'left', marginBottom: 2 }}>{mine ? 'You' : WHO[m.sender_role]} · {timeAgo(m.created_at)}</div>
                <div style={{ padding: '9px 13px', borderRadius: 14, background: mine ? 'linear-gradient(135deg, #ff7689, #ff9ead)' : 'rgba(255,255,255,.09)', color: mine ? '#271515' : undefined, fontSize: 14, overflowWrap: 'anywhere' }}>{m.body}</div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {!data?.length && <p className="muted small">No messages yet. Use this space for deadlines and document questions.</p>}
        <div ref={end} />
      </div>
      {!readOnly && (
        <form onSubmit={send} className="col" style={{ gap: 6 }}>
          <div className="row">
            <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Message about this request" aria-label="Message" maxLength={1000} />
            <button className="btn btn-primary" disabled={busy || !text.trim() || !!live} aria-label="Send"><Send size={16} /></button>
          </div>
          {live && <div className="err">{PRIVACY_MESSAGE(live)}</div>}
        </form>
      )}
    </div>
  );
}
