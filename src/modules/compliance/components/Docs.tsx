import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Download, FileCheck2, FileText, Upload } from 'lucide-react';
import { api } from '../lib/api';
import { saveFile } from '../lib/files';
import { fmtDate } from '../lib/util';
import { useToast } from './ui';
import type { DocumentRow } from '../lib/types';

export function DocRow({ d }: { d: DocumentRow }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  async function dl() {
    setBusy(true);
    try { const r = await saveFile(d.name.replace(/[^\w.\- ]+/g, '_'), await api.fetchDocument(d)); if (r === 'saved') toast('Downloaded ' + d.name); }
    catch (e) { toast((e as Error).message, 'bad'); } finally { setBusy(false); }
  }
  return (
    <motion.div className="row" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} style={{ padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,.06)' }}>
      {d.kind === 'deliverable' ? <FileCheck2 size={18} color="#4fd1a1" /> : <FileText size={18} color="#86c5fa" />}
      <div className="grow"><div style={{ fontSize: 14, overflowWrap: 'anywhere' }}>{d.name}</div><div className="tiny dim">{d.category} · {fmtDate(d.created_at)}</div></div>
      <button className="btn btn-ghost btn-sm" disabled={busy} onClick={dl} aria-label={`Download ${d.name}`}><Download size={14} /> Download</button>
    </motion.div>
  );
}

export function UploadButton({ label, onFile, busy, accept }: { label: string; onFile: (f: File) => void | Promise<void>; busy?: boolean | undefined; accept?: string | undefined }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input ref={ref} type="file" hidden accept={accept} onChange={(e) => { const f = e.target.files?.[0]; if (f) void onFile(f); e.target.value = ''; }} aria-label={label} />
      <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => ref.current?.click()}><Upload size={14} /> {label}</button>
    </>
  );
}

/** A labelled file slot used in forms. */
export function FileSlot({ label, required, file, onPick }: { label: string; required?: boolean | undefined; file?: File | null | undefined; onPick: (f: File | null) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="row" style={{ padding: '10px 12px', borderRadius: 12, border: '1px dashed var(--line)', background: file ? 'rgba(79,209,161,.07)' : 'rgba(255,255,255,.03)' }}>
      <input ref={ref} type="file" hidden aria-label={label} onChange={(e) => onPick(e.target.files?.[0] ?? null)} />
      {file ? <FileCheck2 size={18} color="#4fd1a1" /> : <Upload size={18} color="#8892b0" />}
      <div className="grow small"><b>{label}</b>{required && <span className="err"> *</span>}<div className="tiny dim" style={{ overflowWrap: 'anywhere' }}>{file ? file.name : 'No file chosen'}</div></div>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => ref.current?.click()}>{file ? 'Change' : 'Choose'}</button>
    </div>
  );
}
