import { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, ClipboardCopy, Download, EyeOff, Sparkles } from 'lucide-react';
import { api } from '../lib/api';
import { copyText, saveFile } from '../lib/files';
import { extractToText } from '../lib/extract';
import { Pill, useToast } from './ui';
import type { Assignment, DocumentRow, Firm } from '../lib/types';
import { isDemo } from '../lib/supabase';

export function ExtractPanel({ a, firm, docs, onChange }: { a: Assignment; firm: Firm; docs: DocumentRow[]; onChange: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const svc = api.service(a.service_id)!;
  const r = a.ai;
  const text = r ? extractToText(r, svc, firm) : '';

  async function run() {
    setBusy(true);
    try { await api.extract(a, firm); onChange(); toast('Details extracted'); } catch (e) { toast((e as Error).message, 'bad'); } finally { setBusy(false); }
  }
  async function downloadAll() {
    const mine = docs.filter((d) => d.kind === 'client');
    let n = 0;
    for (const d of mine) { try { await saveFile(d.name.replace(/[^\w.\- ]+/g, '_'), await api.fetchDocument(d)); n++; } catch { /* continue */ } }
    toast(`${n} file${n === 1 ? '' : 's'} downloaded`);
  }

  return (
    <div className="card col" style={{ gap: 14, borderColor: 'rgba(253,153,118,.35)' }}>
      <div className="row between wrap">
        <div className="row"><motion.div animate={{ rotate: [0, 15, -10, 0] }} transition={{ repeat: Infinity, duration: 3, repeatDelay: 2 }}><Sparkles size={20} color="#fd9976" /></motion.div><h3 style={{ margin: 0 }}>AI agent: official portal details</h3></div>
        <button className="btn btn-primary btn-sm" disabled={busy} onClick={run}>{busy ? 'Reading files...' : r ? 'Run again' : 'Extract details'}</button>
      </div>
      {!r && <p className="muted small">Collects everything from the client's profile, the service form and the uploaded files into the layout of the official portal ({svc.portal.map((p) => p.section).join(', ')}), so you can fill it in without opening each file.</p>}
      {r && (
        <>
          <p className="small">{r.summary}</p>
          {isDemo && r.mode === 'demo' && <p className="hint">Demo mode: values come from the forms and file names. With the AI service connected, values are also read from inside the files.</p>}
          <div className="row wrap">
            <button className="btn btn-ghost btn-sm" onClick={async () => { toast((await copyText(text)) ? 'Copied to clipboard' : 'Could not copy', 'ok'); }}><ClipboardCopy size={14} /> Copy all</button>
            <button className="btn btn-ghost btn-sm" onClick={async () => { if ((await saveFile(`${a.ref} portal details.txt`, text)) === 'saved') toast('Saved'); }}><Download size={14} /> Download text</button>
            <button className="btn btn-ghost btn-sm" onClick={downloadAll}><Download size={14} /> Download client files</button>
          </div>
          {r.sections.map((s) => (
            <div key={s.section}>
              <div className="section-title" style={{ marginBottom: 6 }}>{s.section}</div>
              {s.fields.map((f, i) => (
                <motion.div key={f.label} className="row wrap" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.02 }} style={{ padding: '7px 0', borderBottom: '1px solid rgba(255,255,255,.05)', alignItems: 'flex-start' }}>
                  <span style={{ width: 22, paddingTop: 2 }}>{f.status === 'found' ? <CheckCircle2 size={16} color="#4fd1a1" /> : f.status === 'hidden' ? <EyeOff size={16} color="#8892b0" /> : <AlertCircle size={16} color="#fd9976" />}</span>
                  <span className="small muted" style={{ width: 190 }}>{f.label}</span>
                  <span className="grow small" style={{ overflowWrap: 'anywhere' }}>{f.value || <i className="dim">Check before filing</i>}</span>
                  <Pill tone={f.status === 'found' ? 'ok' : f.status === 'check' ? 'warn' : 'muted'}>{f.source}</Pill>
                </motion.div>
              ))}
            </div>
          ))}
        </>
      )}
    </div>
  );
}
