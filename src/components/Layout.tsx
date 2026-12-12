import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { CircleDot, Menu, Minus, Phone, Plus, Search, ShieldCheck, ShoppingCart, Trash2, User, X, Truck, CreditCard, BadgeCheck, Share2, Send, Mail, MapPin } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { useCatalog } from "@/hooks/useCatalog";
import { effPrice } from "@/lib/types";
import { fetchStore } from "@/lib/api";
import { isLive } from "@/lib/supabase";
import { num, toman } from "@/lib/format";

const NAV = [
  ["/passenger-tires", "لاستیک خودروهای سواری"], ["/truck-tires", "لاستیک خودروهای سنگین"],
  ["/brands", "برندهای لاستیک"], ["/buying-guide", "راهنمای انتخاب لاستیک"], ["/contact", "تماس با ما"],
] as const;

export const Logo = ({ light = false }: { light?: boolean }) => (
  <Link to="/" className="flex items-center gap-2.5" aria-label="بازرگانی لاستیک مهین‌پور - صفحه اصلی">
    <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand text-white"><CircleDot className="h-6 w-6" /></span>
    <span className={`text-xl font-bold tracking-tight ${light ? "text-white" : "text-ink"}`}>مهین<span className="text-brand">‌پور</span></span>
  </Link>
);

function SearchBox() {
  const { products } = useCatalog(); const nav = useNavigate();
  const [q, setQ] = useState(""); const [open, setOpen] = useState(false); const ref = useRef<HTMLDivElement>(null);
  const hits = useMemo(() => {
    const t = q.trim().toLowerCase().replace(/\s/g, ""); if (t.length < 2 || !products) return [];
    return products.filter((p) => (p.title + p.brand.name + p.spec.size_label + p.model).toLowerCase().replace(/\s/g, "").includes(t)).slice(0, 6);
  }, [q, products]);
  useEffect(() => { const h = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false); document.addEventListener("mousedown", h); return () => document.removeEventListener("mousedown", h); }, []);
  return (
    <div ref={ref} className="relative w-full">
      <form onSubmit={(e) => { e.preventDefault(); setOpen(false); nav(`/search?q=${encodeURIComponent(q)}`); }} role="search">
        <input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} placeholder="جستجوی برند، مدل یا سایز؛ مثلاً 205/55R16"
          className="h-11 w-full rounded-xl border border-zinc-200 bg-mist pe-4 ps-12 text-sm outline-none transition focus:border-brand focus:bg-white" aria-label="جستجوی محصول" />
        <button className="absolute start-1.5 top-1.5 grid h-8 w-9 place-items-center rounded-lg bg-brand text-white" aria-label="جستجو"><Search className="h-4 w-4" /></button>
      </form>
      {open && q.length >= 2 && (
        <div className="absolute inset-x-0 top-12 z-50 overflow-hidden rounded-xl border bg-white shadow-2xl">
          {hits.length === 0 ? <p className="p-4 text-sm text-zinc-500">نتیجه‌ای پیدا نشد. سایز را به شکل 205/55R16 امتحان کنید.</p> :
            hits.map((p) => (
              <Link key={p.id} to={`/product/${p.slug}`} onClick={() => setOpen(false)} className="flex items-center gap-3 p-3 text-sm hover:bg-mist">
                <img src={p.images[0]} alt="" className="h-10 w-10 rounded-lg object-cover" />
                <span className="flex-1 line-clamp-1">{p.title}</span><span className="text-xs font-bold text-brand">{toman(effPrice(p))}</span>
              </Link>))}
        </div>)}
    </div>
  );
}

function CartDrawer() {
  const { cart, catalog, setQty, remove, cartOpen, setCartOpen, subtotal, count } = useApp(); const nav = useNavigate();
  useEffect(() => { document.body.style.overflow = cartOpen ? "hidden" : ""; }, [cartOpen]);
  return (
    <div className={`fixed inset-0 z-[70] ${cartOpen ? "" : "pointer-events-none"}`} aria-hidden={!cartOpen}>
      <div onClick={() => setCartOpen(false)} className={`absolute inset-0 bg-black/50 transition-opacity ${cartOpen ? "opacity-100" : "opacity-0"}`} />
      <aside className={`absolute inset-y-0 left-0 flex w-full max-w-md flex-col bg-white shadow-2xl transition-transform duration-300 ${cartOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between border-b p-4"><h2 className="font-bold">سبد خرید ({num(count)})</h2><button onClick={() => setCartOpen(false)} aria-label="بستن"><X /></button></div>
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {cart.length === 0 && <div className="py-16 text-center text-zinc-500"><ShoppingCart className="mx-auto mb-3 h-12 w-12 text-zinc-300" />سبد خرید شما خالی است.<br /><button onClick={() => { setCartOpen(false); nav("/passenger-tires"); }} className="mt-4 rounded-xl bg-ink px-5 py-2 text-sm font-bold text-white">مشاهده لاستیک‌ها</button></div>}
          {cart.map((l) => { const p = catalog.get(l.id); if (!p) return null; return (
            <div key={l.id} className="flex gap-3 rounded-xl border p-3">
              <img src={p.images[0]} alt="" className="h-20 w-20 rounded-lg object-cover" />
              <div className="flex-1 text-sm"><div className="line-clamp-2 font-bold">{p.title}</div><div className="mt-1 text-brand">{toman(effPrice(p))}</div>
                <div className="mt-2 flex items-center gap-2">
                  <button onClick={() => setQty(l.id, l.qty - 1)} className="grid h-8 w-8 place-items-center rounded-lg border" aria-label="کم کردن"><Minus className="h-4 w-4" /></button>
                  <span className="w-6 text-center font-bold">{num(l.qty)}</span>
                  <button onClick={() => setQty(l.id, l.qty + 1)} className="grid h-8 w-8 place-items-center rounded-lg border" aria-label="زیاد کردن"><Plus className="h-4 w-4" /></button>
                  <button onClick={() => remove(l.id)} className="ms-auto text-red-500" aria-label="حذف"><Trash2 className="h-4 w-4" /></button></div></div>
            </div>); })}
        </div>
        {cart.length > 0 && <div className="space-y-3 border-t bg-mist p-4">
          <div className="flex justify-between font-bold"><span>جمع کالاها</span><span>{toman(subtotal)}</span></div>
          <button onClick={() => { setCartOpen(false); nav("/checkout"); }} className="w-full rounded-xl bg-brand py-3 font-bold text-white hover:bg-brand-dark">ادامه و ثبت سفارش</button>
          <button onClick={() => { setCartOpen(false); nav("/cart"); }} className="w-full rounded-xl border bg-white py-2.5 text-sm font-bold">مشاهده سبد خرید</button></div>}
      </aside>
    </div>
  );
}

export default function Layout() {
  const { count, setCartOpen, user, isStaff, toasts } = useApp(); const { pathname } = useLocation();
  const [menu, setMenu] = useState(false); const [scrolled, setScrolled] = useState(false);
  const [store, setStore] = useState({ name: "بازرگانی لاستیک مهین‌پور", phone: "021-91000000", email: "info@example.com", address: "" });
  useEffect(() => { fetchStore().then(setStore).catch(() => {}); }, []);
  useEffect(() => { setMenu(false); window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => { const h = () => setScrolled(window.scrollY > 40); h(); window.addEventListener("scroll", h, { passive: true }); return () => window.removeEventListener("scroll", h); }, []);
  const link = ({ isActive }: { isActive: boolean }) => `relative py-3 text-sm font-bold transition hover:text-brand ${isActive ? "text-brand" : "text-ink"}`;
  return (
    <div className="min-h-screen bg-white">
      {!isLive && <div className="bg-amber-400 px-4 py-1.5 text-center text-xs font-bold text-ink">حالت پیش‌نمایش: اتصال Supabase تنظیم نشده؛ فقط کاتالوگ نمایشی فعال است و ثبت‌نام، خرید و پنل مدیریت غیرفعال‌اند.</div>}
      <div className="hidden bg-ink text-xs text-zinc-300 md:block"><div className="container-x flex h-9 items-center justify-between"><span>ارسال به سراسر کشور · ضمانت اصالت کالا</span>
        <a href={`tel:${store.phone}`} className="flex items-center gap-1.5 font-bold text-white" dir="ltr"><Phone className="h-3.5 w-3.5 text-brand" />{store.phone}</a></div></div>
      <header className={`sticky top-0 z-50 border-b bg-white/95 backdrop-blur transition-shadow ${scrolled ? "shadow-md" : ""}`}>
        <div className="container-x flex h-16 items-center gap-3 md:gap-6">
          <button className="lg:hidden" onClick={() => setMenu(true)} aria-label="منو"><Menu /></button>
          <Logo />
          <div className="hidden flex-1 md:block"><SearchBox /></div>
          <div className="ms-auto flex items-center gap-2 md:ms-0">
            <Link to={user ? "/account" : "/login"} className="flex h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold hover:bg-mist"><User className="h-5 w-5" /><span className="hidden sm:inline">{user ? "حساب من" : "ورود / ثبت‌نام"}</span></Link>
            {isStaff && <Link to="/admin" className="hidden rounded-xl bg-ink px-3 py-2 text-xs font-bold text-white sm:block">پنل مدیریت</Link>}
            <button onClick={() => setCartOpen(true)} className="relative grid h-11 w-11 place-items-center rounded-xl bg-ink text-white transition hover:bg-brand" aria-label="سبد خرید">
              <ShoppingCart className="h-5 w-5" />{count > 0 && <span className="absolute -end-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-[11px] font-bold">{num(count)}</span>}</button>
          </div>
        </div>
        <nav className="hidden border-t lg:block" aria-label="دسته‌بندی‌ها"><div className="container-x flex gap-8">{NAV.map(([to, t]) => <NavLink key={to} to={to} className={link}>{t}</NavLink>)}</div></nav>
        <div className="container-x pb-3 md:hidden"><SearchBox /></div>
      </header>
      {menu && <div className="fixed inset-0 z-[60] lg:hidden"><div className="absolute inset-0 bg-black/50" onClick={() => setMenu(false)} />
        <div className="absolute inset-y-0 end-0 w-72 bg-ink p-5 text-white"><div className="mb-6 flex items-center justify-between"><Logo light /><button onClick={() => setMenu(false)} aria-label="بستن"><X /></button></div>
          <ul className="space-y-1">{[["/", "صفحه اصلی"], ...NAV, ["/blog", "مقالات آموزشی"], ["/faq", "سوالات متداول"]].map(([to, t]) => <li key={to}><Link to={to} className="block rounded-xl px-3 py-3 font-bold hover:bg-white/10">{t}</Link></li>)}
            <li><Link to={user ? "/account" : "/login"} className="block rounded-xl bg-brand px-3 py-3 text-center font-bold">{user ? "حساب من" : "ورود / ثبت‌نام"}</Link></li></ul>
          <a href={`tel:${store.phone}`} className="mt-6 flex items-center gap-2 text-sm text-zinc-300" dir="ltr"><Phone className="h-4 w-4 text-brand" />{store.phone}</a></div></div>}
      <main><Outlet /></main>
      <footer className="mt-24 bg-ink text-zinc-300">
        <div className="container-x grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4"><Logo light /><p className="text-sm leading-8">فروشگاه تخصصی لاستیک خودروهای سواری و سنگین؛ با ضمانت اصالت، قیمت رقابتی و ارسال مطمئن.</p>
            <div className="flex gap-2">{[Share2, Send, Mail].map((I, i) => <a key={i} href="#" aria-label="شبکه اجتماعی" className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 transition hover:bg-brand"><I className="h-5 w-5" /></a>)}</div></div>
          <div><h3 className="mb-4 font-bold text-white">دسترسی سریع</h3><ul className="space-y-2 text-sm">{[["/about", "درباره ما"], ["/contact", "تماس با ما"], ["/faq", "سوالات متداول"], ["/blog", "مقالات آموزشی"], ["/terms", "قوانین و مقررات"]].map(([t, l]) => <li key={t}><Link className="hover:text-brand" to={t}>{l}</Link></li>)}</ul></div>
          <div><h3 className="mb-4 font-bold text-white">راهنمای مشتریان</h3><ul className="space-y-2 text-sm">{[["/buying-guide", "راهنمای خرید لاستیک"], ["/shipping-returns", "شرایط ارسال و بازگشت کالا"], ["/account", "پیگیری سفارش"], ["/brands", "برندها"]].map(([t, l]) => <li key={t}><Link className="hover:text-brand" to={t}>{l}</Link></li>)}</ul></div>
          <div><h3 className="mb-4 font-bold text-white">تماس با ما</h3><ul className="space-y-3 text-sm"><li className="flex gap-2" dir="ltr"><Phone className="h-4 w-4 shrink-0 text-brand" />{store.phone}</li><li className="flex gap-2" dir="ltr"><Mail className="h-4 w-4 shrink-0 text-brand" />{store.email}</li><li className="flex gap-2"><MapPin className="h-4 w-4 shrink-0 text-brand" />{store.address}</li></ul></div>
        </div>
        <div className="border-t border-white/10"><div className="container-x flex flex-col items-center justify-between gap-4 py-5 text-xs md:flex-row">
          <div className="flex flex-wrap gap-4"><span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-brand" />پرداخت امن</span><span className="flex items-center gap-1.5"><BadgeCheck className="h-4 w-4 text-brand" />ضمانت اصالت</span><span className="flex items-center gap-1.5"><CreditCard className="h-4 w-4 text-brand" />درگاه بانکی معتبر</span><span className="flex items-center gap-1.5"><Truck className="h-4 w-4 text-brand" />ارسال به سراسر کشور</span></div>
          <p>© {num(1405)} {store.name}. تمامی حقوق محفوظ است.</p></div></div>
      </footer>
      <CartDrawer />
      <div className="fixed bottom-4 start-1/2 z-[80] flex -translate-x-1/2 flex-col gap-2" aria-live="polite" role="status">{toasts.map((t) => <div key={t.id} className="rise rounded-xl bg-ink px-5 py-3 text-sm font-bold text-white shadow-2xl ring-1 ring-brand/50">{t.msg}</div>)}</div>
    </div>
  );
}
