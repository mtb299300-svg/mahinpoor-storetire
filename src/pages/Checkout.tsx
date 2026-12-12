import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, Lock } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { useCatalog } from "@/hooks/useCatalog";
import { fetchShipping, placeOrderAndPay, previewCoupon, type CheckoutForm } from "@/lib/api";
import { supabase, isLive } from "@/lib/supabase";
import { effPrice, type ShippingMethod } from "@/lib/types";
import { faDigitsToEn, num, toman } from "@/lib/format";
import Seo from "@/components/shop/Seo";

const Field = ({ label, err, ...p }: { label: string; err?: string } & React.InputHTMLAttributes<HTMLInputElement>) => (
  <label className="block text-sm font-bold">{label}<input {...p} className={`mt-1.5 h-12 w-full rounded-xl border px-3 font-normal outline-none focus:border-brand ${err ? "border-red-400" : ""}`} />{err && <span className="text-xs font-normal text-red-600">{err}</span>}</label>);

export default function Checkout() {
  const { cart, catalog, subtotal, user, toast, ready } = useApp(); useCatalog();
  const [ship, setShip] = useState<ShippingMethod[]>([]); const [sid, setSid] = useState("");
  const [f, setF] = useState<CheckoutForm>({ name: "", mobile: "", province: "", city: "", address: "", postal: "", note: "" });
  const [code, setCode] = useState(""); const [disc, setDisc] = useState(0); const [applied, setApplied] = useState("");
  const [errs, setErrs] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false); const [serverErr, setServerErr] = useState(""); const [gw, setGw] = useState("online");
  const [addrs, setAddrs] = useState<{ id: string; recipient: string; mobile: string; province: string; city: string; address: string; postal_code: string }[]>([]);
  useEffect(() => { fetchShipping().then((s) => { setShip(s); setSid(s[0]?.id ?? ""); }).catch(() => {}); }, []);
  useEffect(() => { if (user) supabase.from("addresses").select("*").eq("user_id", user.id).then(({ data }) => setAddrs(data ?? [])); }, [user]);
  const method = ship.find((s) => s.id === sid);
  const after = subtotal - disc;
  const shipCost = method ? (method.free_over !== null && method.free_over !== undefined && after >= method.free_over ? 0 : method.cost) : 0;
  const total = after + shipCost;
  const installment = Math.ceil(total / 4);
  const lines = useMemo(() => cart.map((l) => ({ l, p: catalog.get(l.id) })).filter((x) => x.p), [cart, catalog]);
  const set = (k: keyof CheckoutForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((s) => ({ ...s, [k]: k === "mobile" || k === "postal" ? faDigitsToEn(e.target.value) : e.target.value }));
  const apply = async () => {
    try { const d = await previewCoupon(code, subtotal); setDisc(d); setApplied(code); toast(`کد تخفیف اعمال شد: ${toman(d)}`); } catch (e) { setDisc(0); setApplied(""); toast((e as Error).message); }
  };
  useEffect(() => { if (applied && code === applied) previewCoupon(applied, subtotal).then(setDisc).catch(() => { setDisc(0); setApplied(""); }); }, [subtotal]); // eslint-disable-line
  const submit = async () => {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 3) e.name = "نام و نام خانوادگی را کامل وارد کنید";
    if (!/^09\d{9}$/.test(f.mobile)) e.mobile = "شماره موبایل باید مانند 09121234567 باشد";
    if (!f.province.trim()) e.province = "استان را وارد کنید"; if (!f.city.trim()) e.city = "شهر را وارد کنید";
    if (f.address.trim().length < 10) e.address = "آدرس کامل را وارد کنید";
    if (!/^\d{10}$/.test(f.postal)) e.postal = "کد پستی ۱۰ رقمی است";
    setErrs(e); if (Object.keys(e).length) return;
    setBusy(true); setServerErr("");
    try {
      const { url } = await placeOrderAndPay(cart.map((l) => ({ product_id: l.id, quantity: l.qty })), sid, applied, f, gw);
      window.location.href = url; // official gateway page
    } catch (x) { setServerErr((x as Error).message); setBusy(false); }
  };
  if (cart.length === 0) return <div className="container-x py-24 text-center"><p className="font-bold">سبد خرید خالی است.</p><Link to="/passenger-tires" className="text-brand">مشاهده لاستیک‌ها</Link></div>;
  if (!isLive) return <div className="container-x py-24 text-center"><p className="mx-auto max-w-md rounded-2xl bg-amber-50 p-6 text-sm leading-8">ثبت سفارش نیازمند اتصال به Supabase و درگاه پرداخت است. فایل <code dir="ltr">.env</code> را مطابق <code dir="ltr">supabase/README.md</code> تنظیم کنید.</p></div>;
  if (ready && !user) return <div className="container-x py-24 text-center"><p className="mb-4 font-bold">برای ثبت سفارش ابتدا وارد حساب کاربری شوید.</p><Link to="/login?next=/checkout" className="rounded-xl bg-brand px-6 py-3 font-bold text-white">ورود / ثبت‌نام</Link></div>;
  return (
    <div className="container-x py-10"><Seo title="ثبت سفارش" /><h1 className="mb-8 text-2xl font-bold">تکمیل سفارش</h1>
      <div className="grid gap-8 lg:grid-cols-[1fr_24rem]">
        <div className="space-y-6">
          <section className="space-y-4 rounded-2xl border p-5 md:p-6"><h2 className="font-bold">اطلاعات گیرنده و آدرس</h2>
            {addrs.length > 0 && <select aria-label="آدرس ذخیره‌شده" className="h-12 w-full rounded-xl border bg-white px-3 text-sm" defaultValue="" onChange={(e) => { const a = addrs.find((x) => x.id === e.target.value); if (a) setF((s) => ({ ...s, name: a.recipient, mobile: a.mobile, province: a.province, city: a.city, address: a.address, postal: a.postal_code })); }}><option value="">انتخاب از آدرس‌های ذخیره‌شده…</option>{addrs.map((a) => <option key={a.id} value={a.id}>{a.recipient} — {a.city}، {a.address.slice(0, 30)}</option>)}</select>}
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="نام و نام خانوادگی" value={f.name} onChange={set("name")} err={errs.name} autoComplete="name" />
              <Field label="شماره موبایل" value={f.mobile} onChange={set("mobile")} err={errs.mobile} inputMode="numeric" dir="ltr" placeholder="09121234567" maxLength={11} />
              <Field label="استان" value={f.province} onChange={set("province")} err={errs.province} />
              <Field label="شهر" value={f.city} onChange={set("city")} err={errs.city} />
              <Field label="کد پستی" value={f.postal} onChange={set("postal")} err={errs.postal} inputMode="numeric" dir="ltr" maxLength={10} /></div>
            <label className="block text-sm font-bold">آدرس کامل<textarea value={f.address} onChange={set("address")} rows={3} className={`mt-1.5 w-full rounded-xl border p-3 font-normal outline-none focus:border-brand ${errs.address ? "border-red-400" : ""}`} />{errs.address && <span className="text-xs font-normal text-red-600">{errs.address}</span>}</label>
            <label className="block text-sm font-bold">توضیحات سفارش (اختیاری)<textarea value={f.note} onChange={set("note")} rows={2} className="mt-1.5 w-full rounded-xl border p-3 font-normal outline-none focus:border-brand" /></label></section>
          <section className="rounded-2xl border p-5 md:p-6"><h2 className="mb-4 font-bold">روش ارسال</h2><div className="space-y-2">{ship.map((s) => (
            <label key={s.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 ${sid === s.id ? "border-brand bg-brand-soft" : ""}`}><input type="radio" name="ship" checked={sid === s.id} onChange={() => setSid(s.id)} className="accent-[#FF6B00]" /><span className="flex-1"><b>{s.name}</b><br /><span className="text-xs text-zinc-500">{s.eta_text}</span></span><span className="text-sm font-bold">{s.free_over !== null && after >= s.free_over ? "رایگان" : toman(s.cost)}</span></label>))}</div></section>
          <section className="rounded-2xl border p-5 md:p-6"><h2 className="mb-4 font-bold">روش پرداخت</h2><div className="space-y-2">
            <label className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 ${gw === "online" ? "border-brand bg-brand-soft" : ""}`}><input type="radio" name="gw" checked={gw === "online"} onChange={() => setGw("online")} className="accent-[#FF6B00]" /><span className="flex-1"><b>پرداخت آنلاین</b><br /><span className="text-xs text-zinc-500">پرداخت یکجا از طریق درگاه بانکی زرین‌پال</span></span><span className="text-sm font-bold">{toman(total)}</span></label>
            <label className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 ${gw === "snappay" ? "border-brand bg-brand-soft" : ""}`}><input type="radio" name="gw" checked={gw === "snappay"} onChange={() => setGw("snappay")} className="accent-[#FF6B00]" /><span className="flex-1"><b>پرداخت در ۴ قسط با اسنپ‌پی</b><br /><span className="text-xs text-zinc-500">اعتبارسنجی در صفحه اسنپ‌پی انجام می‌شود؛ هر قسط ماهانه یک‌چهارم مبلغ است</span></span><span className="text-sm font-bold">{toman(installment)} <span className="text-xs font-normal text-zinc-500">× ۴ قسط</span></span></label>
          </div></section>
        </div>
        <aside className="self-start rounded-2xl bg-ink p-6 text-white lg:sticky lg:top-36">
          <h2 className="mb-4 font-bold">خلاصه سفارش</h2>
          <ul className="mb-4 space-y-2 border-b border-white/10 pb-4 text-sm">{lines.map(({ l, p }) => p && <li key={l.id} className="flex justify-between gap-3"><span className="line-clamp-1">{p.brand.name} {p.spec.size_label} × {num(l.qty)}</span><span className="shrink-0">{toman(effPrice(p) * l.qty)}</span></li>)}</ul>
          <div className="mb-4 flex gap-2"><input value={code} onChange={(e) => setCode(e.target.value)} placeholder="کد تخفیف" dir="ltr" className="h-11 min-w-0 flex-1 rounded-xl bg-white/10 px-3 text-sm outline-none placeholder:text-zinc-500" /><button onClick={apply} className="rounded-xl bg-white/15 px-4 text-sm font-bold hover:bg-white/25">اعمال</button></div>
          <dl className="space-y-2 text-sm"><div className="flex justify-between"><dt className="text-zinc-300">جمع کالاها</dt><dd>{toman(subtotal)}</dd></div>
            {disc > 0 && <div className="flex justify-between text-emerald-400"><dt>تخفیف</dt><dd>- {toman(disc)}</dd></div>}
            <div className="flex justify-between"><dt className="text-zinc-300">هزینه ارسال</dt><dd>{shipCost ? toman(shipCost) : "رایگان"}</dd></div>
            <div className="flex justify-between border-t border-white/10 pt-3 text-lg font-bold"><dt>مبلغ قابل پرداخت</dt><dd className="text-brand">{toman(total)}</dd></div></dl>
          {serverErr && <p className="mt-4 rounded-xl bg-red-500/20 p-3 text-sm text-red-200" role="alert">{serverErr}</p>}
          <button disabled={busy} onClick={submit} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-3.5 font-bold hover:bg-brand-dark disabled:opacity-60">{busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Lock className="h-4 w-4" />}ثبت سفارش و پرداخت</button>
          <p className="mt-3 text-center text-[11px] text-zinc-400">مبلغ نهایی هنگام ثبت، دوباره از سرور محاسبه می‌شود.</p>
        </aside>
      </div></div>);
}
