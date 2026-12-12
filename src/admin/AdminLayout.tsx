import { useState } from "react";
import { Link, NavLink, Navigate, Outlet, useNavigate } from "react-router-dom";
import { BarChart3, Boxes, FileText, LogOut, Package, Receipt, Settings, Tag, Users, Warehouse } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { supabase, isLive } from "@/lib/supabase";

const LINKS = [["/admin", "داشبورد", BarChart3], ["/admin/products", "محصولات", Package], ["/admin/inventory", "موجودی انبار", Warehouse], ["/admin/orders", "سفارش‌ها", Receipt], ["/admin/customers", "مشتریان", Users], ["/admin/coupons", "تخفیف‌ها", Tag], ["/admin/content", "محتوای سایت", FileText], ["/admin/settings", "تنظیمات", Settings]] as const;

export function AdminLogin() {
  const nav = useNavigate(); const { user, isStaff, ready } = useApp(); const [v, setV] = useState({ e: "", p: "" }); const [err, setErr] = useState("");
  if (ready && user && isStaff) return <Navigate to="/admin" />;
  return (
    <div className="grid min-h-screen place-items-center bg-ink p-4"><form className="w-full max-w-sm space-y-4 rounded-3xl bg-white p-8" onSubmit={async (e) => { e.preventDefault(); setErr(""); if (!isLive) return setErr("Supabase تنظیم نشده است"); const { error } = await supabase.auth.signInWithPassword({ email: v.e, password: v.p }); if (error) setErr("ایمیل یا گذرواژه نادرست است"); else nav("/admin"); }}>
      <h1 className="text-xl font-bold">ورود به پنل مدیریت</h1>
      <input aria-label="ایمیل" type="email" dir="ltr" placeholder="ایمیل" value={v.e} onChange={(e) => setV({ ...v, e: e.target.value })} className="h-12 w-full rounded-xl border px-3" required />
      <input aria-label="گذرواژه" type="password" dir="ltr" placeholder="گذرواژه" value={v.p} onChange={(e) => setV({ ...v, p: e.target.value })} className="h-12 w-full rounded-xl border px-3" required />
      {err && <p className="text-sm text-red-600" role="alert">{err}</p>}
      {ready && user && !isStaff && <p className="text-sm text-red-600">این حساب دسترسی مدیریتی ندارد.</p>}
      <button className="h-12 w-full rounded-xl bg-brand font-bold text-white">ورود</button></form></div>);
}

export default function AdminLayout() {
  const { user, isStaff, ready, signOut } = useApp(); const [open, setOpen] = useState(false);
  if (!ready) return null;
  if (!user || !isStaff) return <Navigate to="/admin/login" replace />; // UI guard only: real enforcement is RLS + is_admin() in the DB
  return (
    <div className="min-h-screen bg-mist lg:flex" dir="rtl">
      <aside className={`${open ? "fixed inset-0 z-50 flex" : "hidden"} lg:static lg:flex`}>
        <div className="flex w-64 flex-col bg-ink p-4 text-white"><Link to="/" className="mb-6 flex items-center gap-2 font-bold"><Boxes className="text-brand" />پنل بازرگانی لاستیک مهین‌پور</Link>
          <nav className="flex-1 space-y-1">{LINKS.map(([to, t, I]) => <NavLink key={to} to={to} end={to === "/admin"} onClick={() => setOpen(false)} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold transition ${isActive ? "bg-brand" : "text-zinc-300 hover:bg-white/10"}`}><I className="h-5 w-5" />{t}</NavLink>)}</nav>
          <button onClick={async () => { await signOut(); }} className="flex items-center gap-2 px-3 py-2 text-sm text-zinc-400"><LogOut className="h-4 w-4" />خروج</button></div>
        <div className="flex-1 bg-black/50 lg:hidden" onClick={() => setOpen(false)} /></aside>
      <div className="min-w-0 flex-1"><div className="flex h-14 items-center gap-3 border-b bg-white px-4 lg:hidden"><button onClick={() => setOpen(true)} aria-label="منو" className="font-bold">☰ منو</button></div>
        <div className="p-4 md:p-8"><Outlet /></div></div>
    </div>);
}
