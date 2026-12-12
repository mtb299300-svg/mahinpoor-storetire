import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { placeOrderAndPayRetry } from "@/lib/api";
import { CheckCircle2, Printer, XCircle, AlertTriangle } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/context/AppContext";
import { STATUS_COLOR, STATUS_FA, type OrderItem, type OrderRow } from "@/lib/types";
import { jdate, num, toman } from "@/lib/format";
import Seo from "@/components/shop/Seo";

const STEPS = ["paid", "processing", "ready_to_ship", "shipped", "delivered"];
export function useOrder(id?: string) {
  const [o, setO] = useState<OrderRow | null>(null); const [items, setItems] = useState<OrderItem[]>([]); const [hist, setHist] = useState<{ status: string; created_at: string }[]>([]);
  const [pay, setPay] = useState<{ gateway: string; ref_id: string | null; status: string; verified_at: string | null }[]>([]); const [inv, setInv] = useState<number | null>(null); const [loading, setLoading] = useState(true);
  const load = async () => {
    const { data } = await supabase.from("my_orders").select("*").eq("id", id!).maybeSingle(); setO(data as OrderRow | null);
    const [a, b, c, d] = await Promise.all([supabase.from("order_items").select("*").eq("order_id", id!), supabase.from("order_status_history").select("status,created_at").eq("order_id", id!).order("created_at"), supabase.from("payments").select("gateway,ref_id,status,verified_at").eq("order_id", id!), supabase.from("invoices").select("invoice_number").eq("order_id", id!).maybeSingle()]);
    setItems((a.data ?? []) as OrderItem[]); setHist(b.data ?? []); setPay(c.data ?? []); setInv(d.data?.invoice_number ?? null); setLoading(false);
  };
  useEffect(() => { if (id) load(); }, [id]); // eslint-disable-line
  return { o, items, hist, pay, inv, loading, reload: load };
}

export default function OrderPage({ invoice }: { invoice?: boolean }) {
  const { id } = useParams(); const [sp] = useSearchParams(); const { clear, ready, user, toast } = useApp(); const [retrying, setRetrying] = useState(false);
  const { o, items, hist, pay, inv, loading, reload } = useOrder(id); const result = sp.get("pay");
  useEffect(() => { if (result?.startsWith("success")) clear(); }, [result]); // eslint-disable-line
  useEffect(() => { if (result === "success" && o && o.payment_status !== "paid") { const t = setTimeout(reload, 2500); return () => clearTimeout(t); } }, [result, o]); // eslint-disable-line
  if (loading || !ready) return <div className="container-x py-24 text-center text-zinc-500">در حال بارگذاری…</div>;
  if (!user || !o) return <div className="container-x py-24 text-center"><p className="font-bold">سفارش پیدا نشد یا دسترسی ندارید.</p><Link className="text-brand" to="/login">ورود به حساب</Link></div>;
  const idx = STEPS.indexOf(o.status);
  if (invoice) return (
    <div className="container-x max-w-3xl py-10"><Seo title={`فاکتور ${num(o.order_number)}`} />
      <div className="no-print mb-4 flex justify-end"><button onClick={() => window.print()} className="flex items-center gap-2 rounded-xl bg-ink px-5 py-2.5 text-sm font-bold text-white"><Printer className="h-4 w-4" />چاپ / ذخیره PDF</button></div>
      <div className="rounded-2xl border p-8"><div className="flex justify-between border-b pb-4"><div><h1 className="text-xl font-bold">فاکتور فروش</h1><p className="text-sm text-zinc-500">بازرگانی لاستیک مهین‌پور</p></div><div className="text-sm"><div>شماره فاکتور: {inv ? num(inv) : "—"}</div><div>شماره سفارش: {num(o.order_number)}</div><div>تاریخ: {jdate(o.created_at)}</div></div></div>
        <p className="py-4 text-sm">گیرنده: <b>{o.ship_name}</b> — {o.ship_mobile}<br />{o.ship_province}، {o.ship_city}، {o.ship_address} — کدپستی {num(o.ship_postal)}</p>
        <table className="w-full text-sm"><thead><tr className="bg-mist"><th className="p-2 text-start">کالا</th><th>تعداد</th><th>فی</th><th>جمع</th></tr></thead><tbody>{items.map((i) => <tr key={i.id} className="border-b"><td className="p-2">{i.title}</td><td className="text-center">{num(i.quantity)}</td><td className="text-center">{toman(i.unit_price)}</td><td className="text-center">{toman(i.line_total)}</td></tr>)}</tbody></table>
        <dl className="mr-auto mt-4 w-72 space-y-1 text-sm"><div className="flex justify-between"><dt>جمع کالاها</dt><dd>{toman(o.subtotal)}</dd></div><div className="flex justify-between"><dt>تخفیف</dt><dd>{toman(o.discount)}</dd></div><div className="flex justify-between"><dt>ارسال</dt><dd>{toman(o.shipping_cost)}</dd></div>{o.tax > 0 && <div className="flex justify-between"><dt>مالیات</dt><dd>{toman(o.tax)}</dd></div>}<div className="flex justify-between border-t pt-2 font-bold"><dt>مبلغ نهایی</dt><dd>{toman(o.total)}</dd></div></dl></div></div>);
  return (
    <div className="container-x max-w-4xl py-10"><Seo title={`سفارش ${num(o.order_number)}`} />
      {result && (result.startsWith("success") ? <div className="mb-6 flex items-start gap-3 rounded-2xl bg-emerald-50 p-5 text-emerald-900"><CheckCircle2 className="shrink-0" /><div><b>پرداخت با موفقیت انجام شد.</b><p className="text-sm">سفارش شما ثبت شد. {result === "success_review" && "موجودی کالا هنگام پرداخت بررسی دستی می‌شود؛ همکاران ما با شما تماس می‌گیرند."}</p></div></div>
        : <div className="mb-6 flex items-start gap-3 rounded-2xl bg-red-50 p-5 text-red-900"><XCircle className="shrink-0" /><div><b>{result === "cancelled" ? "پرداخت توسط شما لغو شد." : "پرداخت ناموفق بود."}</b><p className="text-sm">در صورت کسر وجه، مبلغ طبق قوانین بانکی تا ۷۲ ساعت به حساب شما بازمی‌گردد. اگر سفارش هنوز در انتظار پرداخت است می‌توانید دوباره از سبد خرید اقدام کنید.</p></div></div>)}
      {o.status === "pending_payment" && !result && <div className="mb-6 flex gap-3 rounded-2xl bg-amber-50 p-5 text-sm text-amber-900"><AlertTriangle className="shrink-0" />این سفارش هنوز پرداخت نشده است.</div>}
      <div className="rounded-3xl border p-6 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-xl font-bold">سفارش شماره {num(o.order_number)}</h1><p className="text-sm text-zinc-500">{jdate(o.created_at, true)}</p></div><span className={`rounded-full px-4 py-1.5 text-sm font-bold ${STATUS_COLOR[o.status]}`}>{STATUS_FA[o.status]}</span></div>
        {idx >= 0 && <ol className="my-8 grid grid-cols-5 gap-1 text-center text-[11px] md:text-xs">{STEPS.map((s, i) => <li key={s}><div className={`mx-auto mb-2 h-1.5 rounded-full ${i <= idx ? "bg-brand" : "bg-zinc-200"}`} /><span className={i <= idx ? "font-bold" : "text-zinc-400"}>{STATUS_FA[s]}</span></li>)}</ol>}
        {o.tracking_code && <p className="my-4 rounded-xl bg-brand-soft p-4 text-sm">کد رهگیری مرسوله: <b dir="ltr">{o.tracking_code}</b>{o.estimated_delivery && <> — زمان تحویل تخمینی: {o.estimated_delivery}</>}</p>}
        <table className="mt-4 w-full text-sm"><tbody>{items.map((i) => <tr key={i.id} className="border-b"><td className="py-3">{i.title}</td><td className="text-center">{num(i.quantity)} عدد</td><td className="text-end font-bold">{toman(i.line_total)}</td></tr>)}</tbody></table>
        <dl className="mt-4 space-y-1 text-sm md:w-80"><div className="flex justify-between"><dt>جمع کالاها</dt><dd>{toman(o.subtotal)}</dd></div>{o.discount > 0 && <div className="flex justify-between text-emerald-700"><dt>تخفیف</dt><dd>{toman(o.discount)}</dd></div>}<div className="flex justify-between"><dt>ارسال</dt><dd>{toman(o.shipping_cost)}</dd></div><div className="flex justify-between border-t pt-2 text-base font-bold"><dt>مبلغ نهایی</dt><dd>{toman(o.total)}</dd></div></dl>
        <div className="mt-6 grid gap-4 text-sm md:grid-cols-2"><div className="rounded-xl bg-mist p-4"><b>آدرس تحویل</b><p className="mt-1 text-zinc-600">{o.ship_name} — {o.ship_mobile}<br />{o.ship_province}، {o.ship_city}، {o.ship_address}<br />کدپستی: {num(o.ship_postal)}</p></div>
          <div className="rounded-xl bg-mist p-4"><b>پرداخت</b>{pay.length === 0 ? <p className="mt-1 text-zinc-500">تراکنشی ثبت نشده</p> : pay.map((p, i) => <p key={i} className="mt-1 text-zinc-600">{p.gateway} — {p.status === "paid" ? "موفق" : p.status === "initiated" ? "در انتظار" : "ناموفق"}{p.ref_id && <> — کد پیگیری: <b dir="ltr">{p.ref_id}</b></>}</p>)}</div></div>
        {hist.length > 0 && <details className="mt-6 text-sm"><summary className="cursor-pointer font-bold">تاریخچه وضعیت</summary><ul className="mt-2 space-y-1">{hist.map((h, i) => <li key={i}>{jdate(h.created_at, true)} — {STATUS_FA[h.status]}</li>)}</ul></details>}
        <div className="mt-8 flex flex-wrap gap-3">{o.payment_status === "paid" && <Link to={`/order/${o.id}/invoice`} className="rounded-xl bg-ink px-5 py-2.5 text-sm font-bold text-white">مشاهده و دانلود فاکتور</Link>}
          {o.status === "pending_payment" && o.payment_status !== "paid" && <button disabled={retrying} onClick={async () => { setRetrying(true); try { const { url } = await placeOrderAndPayRetry(o.id); window.location.href = url; } catch (e) { toast((e as Error).message); setRetrying(false); } }} className="flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60">{retrying ? <Loader2 className="h-4 w-4 animate-spin" /> : null}پرداخت مجدد این سفارش</button>}
          <Link to="/account" className="rounded-xl border px-5 py-2.5 text-sm font-bold">همه سفارش‌ها</Link></div>
      </div></div>);
}
