import { AnimatePresence, motion } from 'framer-motion';
import { Bell, BellRing, Building2, CheckCircle2, ClipboardList, MessageCircle, X } from 'lucide-react';
import { useNavigate } from '@/modules/compliance/nav';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { timeAgo } from '../../lib/util';
import { Empty, PageHead, Spinner, useData } from '../../components/ui';

const ICON: Record<string, any> = { renewal: BellRing, message: MessageCircle, assignment: ClipboardList, onboarding: Building2, allotment: CheckCircle2, progress: CheckCircle2 };

export default function NotificationsPage() {
  const { user } = useAuth();
  const nav = useNavigate();
  const { data, loading, reload } = useData(() => api.notifications(user!.id), [user?.id], 8000);
  if (loading && !data) return <Spinner />;
  const rows = data ?? [];
  return (
    <div>
      <PageHead title="Notifications" sub="Each alert clears once you open or dismiss it."
        actions={rows.length ? <button className="btn btn-ghost btn-sm" onClick={async () => { await api.clearAll(rows.map((r) => r.id)); void reload(); }}>Clear all</button> : undefined} />
      <div className="col" style={{ gap: 10 }}>
        <AnimatePresence mode="popLayout">
          {rows.map((n) => {
            const I = ICON[n.kind] ?? Bell;
            return (
              <motion.div key={n.id} layout className="card hover row" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 60 }}>
                <div className="iconbtn" style={{ flex: 'none' }}><I size={18} /></div>
                <button className="grow" style={{ textAlign: 'left' }} onClick={async () => { await api.clearNotification(n.id); void reload(); if (n.link) nav(n.link); }}>
                  <div style={{ fontWeight: 600 }}>{n.title}</div>
                  <div className="small muted">{n.body} · {timeAgo(n.created_at)}</div>
                </button>
                <button className="iconbtn" aria-label="Dismiss" onClick={async () => { await api.clearNotification(n.id); void reload(); }}><X size={16} /></button>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {!rows.length && <div className="card"><Empty icon={<Bell />} title="Nothing new" text="Alerts about your requests, deadlines and messages show up here." /></div>}
      </div>
    </div>
  );
}
