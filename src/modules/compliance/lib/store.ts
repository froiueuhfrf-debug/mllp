import { isDemo, supabase } from './supabase';
import { buildSeed, type Tables } from './demoData';
import { uid } from './util';

export type Where = Record<string, string | number | boolean | null | undefined>;
export interface Store {
  select<T>(table: string, where?: Where | undefined, order?: { col: string | undefined; asc?: boolean | undefined }): Promise<T[]>;
  insert<T>(table: string, row: Partial<T> & Record<string, unknown>): Promise<T>;
  update<T>(table: string, id: string, patch: Partial<T> & Record<string, unknown>): Promise<T>;
  remove(table: string, id: string): Promise<void>;
}

// ---------- demo store: everything lives in this browser ----------
const KEY = 'mc-demo-db-v2';
let cache: Tables | null = null;
function db(): Tables {
  if (cache) return cache;
  try { const raw = localStorage.getItem(KEY); if (raw) { cache = JSON.parse(raw); return cache!; } } catch { /* ignore */ }
  cache = buildSeed(); persist(); return cache;
}
function persist() { try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch { /* storage full or blocked */ } }
export function resetDemo() {
  cache = null;
  try { localStorage.removeItem(KEY); localStorage.removeItem('mc-demo-user'); } catch { /* ignore */ }
}

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

const localStore: Store = {
  async select(table, where = {}, order) {
    let rows = (db()[table] ?? []).filter((r) => Object.entries(where).every(([k, v]) => (v === undefined ? true : (r[k] ?? null) === v)));
    if (order) {
      const dir = order.asc ? 1 : -1;
      const col = order.col ?? "";
      rows = [...rows].sort((a: any, b: any) => (a[col] > b[col] ? dir : a[col] < b[col] ? -dir : 0));
    }
    return clone(rows) as any;
  },
  async insert(table, row) {
    const r = { id: uid(), created_at: new Date().toISOString(), ...row };
    (db()[table] ??= []).push(r); persist(); return clone(r) as any;
  },
  async update(table, id, patch) {
    const rows = db()[table] ?? [];
    const i = rows.findIndex((r) => r.id === id);
    if (i < 0) throw new Error('Record not found');
    rows[i] = { ...rows[i], ...patch, ...(table === 'assignments' ? { updated_at: new Date().toISOString() } : {}) };
    persist(); return clone(rows[i]) as any;
  },
  async remove(table, id) {
    const db0 = db(); db0[table] = (db0[table] ?? []).filter((r) => r.id !== id); persist();
  },
};

// ---------- Supabase store ----------
const supaStore: Store = {
  async select(table, where = {}, order) {
    let q: any = supabase!.from(table).select('*');
    for (const [k, v] of Object.entries(where)) {
      if (v === undefined) continue;
      q = v === null ? q.is(k, null) : q.eq(k, v);
    }
    if (order) q = q.order(order.col, { ascending: !!order.asc });
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return data as any;
  },
  async insert(table, row) {
    const { data, error } = await supabase!.from(table).insert(row as any).select().single();
    if (error) throw new Error(error.message);
    return data as any;
  },
  async update(table, id, patch) {
    const { data, error } = await supabase!.from(table).update(patch as any).eq('id', id).select().single();
    if (error) throw new Error(error.message);
    return data as any;
  },
  async remove(table, id) {
    const { error } = await supabase!.from(table).delete().eq('id', id);
    if (error) throw new Error(error.message);
  },
};

export const store: Store = isDemo ? localStore : supaStore;
