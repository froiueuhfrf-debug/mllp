import type React from 'react';
import {
  cloneElement, createContext, isValidElement, useCallback, useContext, useEffect, useId, useRef, useState, type ReactElement, type ReactNode,
} from 'react';
import { AnimatePresence, motion, useInView } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '../lib/util';

const EASE = [0.22, 1, 0.36, 1] as const;

export function Reveal({ children, delay = 0, y = 20, className }: { children: ReactNode; delay?: number | undefined; y?: number | undefined; className?: string | undefined }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-50px' }} transition={{ duration: 0.55, delay, ease: EASE }}>
      {children}
    </motion.div>
  );
}

export function PageIn({ children }: { children: ReactNode }) {
  return <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}>{children}</motion.div>;
}

export function CountUp({ to, prefix = '', suffix = '', duration = 1.1, format }: { to: number; prefix?: string | undefined; suffix?: string | undefined; duration?: number | undefined; format?: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { setV(to); return; }
    let raf = 0; const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / (duration * 1000));
      setV(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, to, duration]);
  const shown = format ? format(v) : Math.round(v).toLocaleString('en-IN');
  return <span ref={ref}>{prefix}{shown}{suffix}</span>;
}

export type Tone = 'ok' | 'warn' | 'bad' | 'info' | 'brand' | 'muted';
export const Pill = ({ tone = 'muted', children, pulse }: { tone?: Tone | undefined; children: ReactNode; pulse?: boolean | undefined }) => (
  <span className={cn('pill', tone !== 'muted' && tone)}>{pulse && <i className="dot pulse" />}{children}</span>
);

export function Progress({ value, tone }: { value: number; tone?: string | undefined }) {
  return <div className="bar" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}><motion.i initial={{ width: 0 }} animate={{ width: `${value}%` }} transition={{ duration: 0.9, ease: EASE }} {...(tone ? { style: { background: tone } } : {})} /></div>;
}

export function Tabs<T extends string>({ value, onChange, items, id = 'tabs' }: { value: T; onChange: (v: T) => void; items: [T, string][]; id?: string | undefined }) {
  return (
    <div className="tabs" role="tablist" style={{ flexWrap: 'wrap' }}>
      {items.map(([k, l]) => (
        <button key={k} role="tab" aria-selected={value === k} className={value === k ? 'on' : ''} onClick={() => onChange(k)}>
          {value === k && <motion.span layoutId={id} className="bg" />}<span className="t">{l}</span>
        </button>
      ))}
    </div>
  );
}

export function Avatar({ src, name, size = 44 }: { src?: string | null | undefined; name: string; size?: number | undefined }) {
  return src
    ? <img src={src} alt="" width={size} height={size} style={{ borderRadius: size / 4, objectFit: 'cover', flex: 'none' }} />
    : <div className="iconbtn" style={{ width: size, height: size, borderRadius: size / 4, fontWeight: 700, flex: 'none' }}>{name.slice(0, 1)}</div>;
}

export function Stat({ label, value, icon, glow, money, suffix, hint }: { label: string; value: number; icon: ReactNode; glow?: string | undefined; money?: boolean | undefined; suffix?: string | undefined; hint?: string | undefined }) {
  return (
    <motion.div className="card kpi" whileHover={{ y: -4 }} style={glow ? ({ ['--glow' as any]: glow } as any) : undefined}>
      <div className="ico">{icon}</div>
      <div className="num"><CountUp to={value} prefix={money ? '₹' : ''} suffix={suffix} /></div>
      <div className="lab">{label}</div>
      {hint && <div className="tiny dim" style={{ marginTop: 4 }}>{hint}</div>}
    </motion.div>
  );
}

export function Empty({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string | undefined; action?: ReactNode | undefined }) {
  return (
    <div className="empty">
      <div className="ico">{icon}</div>
      <h3 style={{ color: 'var(--text)', marginBottom: 4 }}>{title}</h3>
      {text && <p style={{ maxWidth: 380, margin: '0 auto 14px' }}>{text}</p>}
      {action}
    </div>
  );
}

export const Spinner = () => <div className="row" style={{ justifyContent: 'center', padding: 40 }}><div className="spinner" /></div>;

export function Field({ label, hint, children }: { label: string; hint?: string | undefined; children: ReactNode }) {
  const id = useId();
  const control = isValidElement(children) ? cloneElement(children as ReactElement<{ id?: string | undefined }>, { id: (children as ReactElement<{ id?: string | undefined }>).props.id ?? id }) : children;
  return <div className="field"><label htmlFor={id}>{label}</label>{control}{hint && <span className="hint">{hint}</span>}</div>;
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
          <motion.div className="modal" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 30, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.97 }} transition={{ duration: 0.25, ease: EASE }}>
            <div className="row between" style={{ marginBottom: 16 }}>
              <h3 style={{ fontSize: 20 }}>{title}</h3>
              <button className="iconbtn" onClick={onClose} aria-label="Close"><X size={18} /></button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ---------- toasts ----------
type ToastTone = 'ok' | 'bad' | 'warn';
type ToastFn = (msg: string, tone?: ToastTone) => void;
// Kept on globalThis so a hot reload of this file reuses the context the provider already uses.
const tg = globalThis as unknown as { __mcToastCtx?: React.Context<ToastFn> };
const ToastCtx = (tg.__mcToastCtx ??= createContext<ToastFn>(() => {}));
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<{ id: number; msg: string; tone: ToastTone }[]>([]);
  const push = useCallback((msg: string, tone: ToastTone = 'ok') => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x, { id, msg, tone }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 4200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        <AnimatePresence>
          {items.map((t) => (
            <motion.div key={t.id} className={cn('toast', t.tone === 'bad' && 'bad', t.tone === 'warn' && 'warn')}
              initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }}>{t.msg}</motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

// ---------- circular progress ----------
export function Ring({ value, size = 64, stroke = 6, color = 'var(--amber)', children }: { value: number; size?: number | undefined; stroke?: number | undefined; color?: string | undefined; children?: ReactNode | undefined }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="ringbox" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="progress-ring" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,.1)" strokeWidth={stroke} fill="none" />
        <motion.circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - v) }} transition={{ duration: 1.1, ease: EASE }} />
      </svg>
      <div className="inner">{children}</div>
    </div>
  );
}

// ---------- data loading ----------
export function useData<T>(loader: () => Promise<T>, deps: unknown[] = [], pollMs?: number) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const run = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try { setData(await loader()); setError(null); } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => {
    void run();
    const onFocus = () => { if (document.visibilityState === 'visible') void run(true); };
    window.addEventListener('focus', onFocus); document.addEventListener('visibilitychange', onFocus);
    const t = pollMs ? setInterval(() => void run(true), pollMs) : undefined;
    return () => { if (t) clearInterval(t); window.removeEventListener('focus', onFocus); document.removeEventListener('visibilitychange', onFocus); };
  }, [run, pollMs]);
  return { data, loading, error, reload: () => run(true) };
}

export function PageHead({ title, sub, actions }: { title: string; sub?: string | undefined; actions?: ReactNode | undefined }) {
  return (
    <div className="page-head">
      <div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
      {actions && <div className="row wrap">{actions}</div>}
    </div>
  );
}
