import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase, isLive } from "@/lib/supabase";
import { effPrice, type Product } from "@/lib/types";

interface CartLine { id: string; qty: number }
interface Ctx {
  user: User | null; ready: boolean; isStaff: boolean; signOut: () => Promise<void>;
  cart: CartLine[]; add: (p: Product, q?: number) => string | null; setQty: (id: string, q: number) => void; remove: (id: string) => void; clear: () => void;
  count: number; cartOpen: boolean; setCartOpen: (b: boolean) => void;
  toast: (msg: string) => void; toasts: { id: number; msg: string }[];
  catalog: Map<string, Product>; registerProducts: (ps: Product[]) => void;
  subtotal: number;
}
const C = createContext<Ctx>(null as never);
export const useApp = () => useContext(C);
const KEY = "tirekesh.cart.v1";

export function AppProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!isLive);
  const [isStaff, setStaff] = useState(false);
  const [cart, setCart] = useState<CartLine[]>(() => { try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; } });
  const [cartOpen, setCartOpen] = useState(false);
  const [toasts, setToasts] = useState<{ id: number; msg: string }[]>([]);
  const [catalog, setCatalog] = useState<Map<string, Product>>(new Map());

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(cart)); }, [cart]);
  useEffect(() => {
    if (!isLive) return;
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!session) { setStaff(false); return; }
    supabase.from("user_roles").select("role").eq("user_id", session.user.id).then(({ data }) => setStaff(!!data?.length));
  }, [session]);

  const toast = useCallback((msg: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, msg }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);
  const registerProducts = useCallback((ps: Product[]) => setCatalog((m) => { const n = new Map(m); ps.forEach((p) => n.set(p.id, p)); return n; }), []);

  const add = (p: Product, q = 1) => {
    const cur = cart.find((l) => l.id === p.id)?.qty ?? 0;
    if (p.stock <= 0) return "این محصول موجود نیست";
    if (cur + q > p.stock) return `حداکثر موجودی این محصول ${p.stock} عدد است`;
    registerProducts([p]);
    setCart((c) => (c.some((l) => l.id === p.id) ? c.map((l) => (l.id === p.id ? { ...l, qty: l.qty + q } : l)) : [...c, { id: p.id, qty: q }]));
    toast("به سبد خرید اضافه شد");
    return null;
  };
  const setQty = (id: string, q: number) => {
    const p = catalog.get(id);
    const max = p?.stock ?? 99;
    if (q > max) { toast(`حداکثر موجودی ${max} عدد است`); q = max; }
    setCart((c) => (q <= 0 ? c.filter((l) => l.id !== id) : c.map((l) => (l.id === id ? { ...l, qty: q } : l))));
  };
  const value = useMemo<Ctx>(() => ({
    user: session?.user ?? null, ready, isStaff, signOut: async () => { await supabase.auth.signOut(); },
    cart, add, setQty, remove: (id) => setCart((c) => c.filter((l) => l.id !== id)), clear: () => setCart([]),
    count: cart.reduce((s, l) => s + l.qty, 0), cartOpen, setCartOpen, toast, toasts, catalog, registerProducts,
    subtotal: cart.reduce((s, l) => { const p = catalog.get(l.id); return s + (p ? effPrice(p) * l.qty : 0); }, 0),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [session, ready, isStaff, cart, cartOpen, toasts, catalog]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
