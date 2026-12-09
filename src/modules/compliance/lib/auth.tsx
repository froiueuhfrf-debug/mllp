import type React from 'react';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { isDemo, supabase } from './supabase';
import { useNavigate } from '../nav';
const takeNext = (): string | null => null;
import { store } from './store';
import { api } from './api';
import { DEMO_IDS } from './demoData';
import type { Profile, Role, Vendor } from './types';

interface AuthCtx {
  user: Profile | null; vendor: Vendor | null; loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (a: { email: string; password: string; full_name: string; phone?: string | undefined; role: 'client' | 'vendor' }) => Promise<{ needsConfirm: boolean }>;
  demoLogin: (role: Role) => Promise<void>;
  signOut: () => Promise<void>;
  refreshVendor: () => Promise<void>;
}
// Kept on globalThis so a hot reload of this file reuses the same context the provider already uses.
const g = globalThis as unknown as { __mcAuthCtx?: React.Context<AuthCtx> };
const Ctx = (g.__mcAuthCtx ??= createContext<AuthCtx>(null as unknown as AuthCtx));
export const useAuth = () => useContext(Ctx);

const ls = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } },
  del: (k: string) => { try { localStorage.removeItem(k); } catch { /* storage blocked */ } },
};
export const homeFor = (role: Role) => (role === 'client' ? '/compliance' : role === 'vendor' ? '/app/vendor' : '/app/admin');

export function AuthProvider({ children }: { children: ReactNode }) {
  const nav = useNavigate();
  const [user, setUser] = useState<Profile | null>(null);
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [loading, setLoading] = useState(true);

  const loadVendor = useCallback(async (p: Profile | null) => {
    setVendor(p && p.role === 'vendor' ? await api.myVendor(p.id).catch(() => null) : null);
  }, []);

  const loadProfile = useCallback(async (id: string | null) => {
    if (!id) { setUser(null); setVendor(null); return; }
    const rows = await store.select<Profile>('profiles', { id }).catch(() => [] as Profile[]);
    const p = rows[0] ?? null;
    setUser(p); await loadVendor(p);
  }, [loadVendor]);

  // Keep the CA's approval status fresh: an admin may approve it while the CA is signed in.
  useEffect(() => {
    if (!user || user.role !== 'vendor') return;
    const tick = () => { if (document.visibilityState === 'visible') void loadVendor(user); };
    const t = setInterval(tick, 10000);
    window.addEventListener('focus', tick);
    return () => { clearInterval(t); window.removeEventListener('focus', tick); };
  }, [user, loadVendor]);

  useEffect(() => {
    let live = true;
    (async () => {
      if (isDemo) {
        await loadProfile(ls.get('mc-demo-user') ?? DEMO_IDS.client);
      } else {
        const { data } = await supabase!.auth.getSession();
        await loadProfile(data.session?.user.id ?? null);
        // A provider sign-in that returned to this tab: open where the user meant to go.
        const next = data.session ? takeNext() : null;
        if (next && live) nav(next, { replace: true });
      }
      if (live) setLoading(false);
    })();
    if (isDemo) return () => { live = false; };
    const { data: sub } = supabase!.auth.onAuthStateChange((event: unknown, session: { user: { id: string } } | null) => {
      void loadProfile(session?.user.id ?? null);
      if (event === 'SIGNED_IN' && session) {
        const next = takeNext();
        if (next) nav(next, { replace: true });
      }
    });
    return () => { live = false; sub.subscription.unsubscribe(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadProfile]);

  const value = useMemo<AuthCtx>(() => ({
    user, vendor, loading,
    async signIn(email, password) {
      if (isDemo) {
        const p = (await store.select<Profile>('profiles')).find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
        if (!p) throw new Error('No demo account with that email. Use one of the quick-start buttons.');
        ls.set('mc-demo-user', p.id); await loadProfile(p.id); return;
      }
      const { error } = await supabase!.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
    },
    async signUp({ email, password, full_name, phone, role }) {
      if (isDemo) {
        const p = await store.insert<Profile>('profiles', { email, full_name, phone: phone ?? null, role });
        ls.set('mc-demo-user', p.id); await loadProfile(p.id); return { needsConfirm: false };
      }
      const { data, error } = await supabase!.auth.signUp({ email, password, options: { data: { full_name, phone, role } } });
      if (error) throw new Error(error.message);
      return { needsConfirm: !data.session };
    },
    async demoLogin(role) {
      const id = DEMO_IDS[role];
      ls.set('mc-demo-user', id); await loadProfile(id);
    },
    async signOut() {
      if (isDemo) ls.del('mc-demo-user'); else await supabase!.auth.signOut();
      setUser(null); setVendor(null);
    },
    refreshVendor: () => loadVendor(user),
  }), [user, vendor, loading, loadProfile, loadVendor]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
