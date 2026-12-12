import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/context/AppContext";
import { STATUS_COLOR, STATUS_FA, type OrderRow } from "@/lib/types";
import { faDigitsToEn, jdate, num, toman } from "@/lib/format";
import Seo from "@/components/shop/Seo";

interface Addr { id: string; recipient: string; mobile: string; province: string; city: string; address: string; postal_code: string }
const I = (p: React.InputHTMLAttributes<HTMLInputElement>) => <input {...p} className="h-11 w-full rounded-xl border px-3 text-sm outline-none focus:border-brand" />;

export default function Account() {
  const { user, ready, signOut, toast } = useApp(); const [tab, setTab] = useState("orders");
  const [orders, setOrders] = useState<OrderRow[]>([]); const [addrs, setAddrs] = useState<Addr[]>([]);
  const [prof, setProf] = useState({ full_name: "", mobile: "" }); const [pw, setPw] = useState("");
  const [na, setNa] = useState({ recipient: "", mobile: "", province: "", city: "", address: "", postal_code: "" });
  const loadAddr = () => supabase.from("addresses").select("*").then(({ data }) => setAddrs((data ?? []) as Addr[]));
  useEffect(() => { if (!user) return;
    supabase.from("my_orders").select("*").order("created_at", { ascending: false }).then(({ data }) => setOrders((data ?? []) as OrderRow[]));
    supabase.from("profiles").select("full_name,mobile").eq("id", user.id).single().then(({ data }) => data && setProf({ full_name: data.full_name ?? "", mobile: data.mobile ?? "" }));
    loadAddr(); }, [user]);
  if (!ready) return null; if (!user) return <Navigate to="/login?next=/account" />;
  const tabs = [["orders", "سفارش‌ها"], ["payments", "پرداخت‌ها"], ["profile", "پروفایل"], ["addresses", "آدرس‌ها"], ["password", "تغییر گذرواژه"]];
  return (
    <div className="container-x py-10"><Seo title="حساب کاربری" />
      <div className="mb-6 flex items-center justify-between"><h1 className="text-2xl font-bold">حساب کاربری</h1><button onClick={signOut} className="text-sm font-bold text-red-600">خروج</button></div>
      <div className="mb-6 flex gap-2 overflow-x-auto" role="tablist">{tabs.map(([k, t]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`shrink-0 rounded-xl px-4 py-2 text-sm font-bold ${tab === k ? "bg-ink text-white" : "bg-mist"}`}>{t}</button>)}</div>
      {tab === "orders" && (orders.length === 0 ? <p className="rounded-2xl bg-mist p-10 text-center">هنوز سفارشی ثبت نکرده‌اید. <Link className="text-brand" to="/passenger-tires">شروع خرید</Link></p> :
        <ul className="space-y-3">{orders.map((o) => <li key={o.id}><Link to={`/order/${o.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 transition hover:border-brand"><div><b>سفارش {num(o.order_number)}</b><div className="text-xs text-zinc-500">{jdate(o.created_at)}</div></div><span className={`rounded-full px-3 py-1 text-xs font-bold ${STATUS_COLOR[o.status]}`}>{STATUS_FA[o.status]}</span><b>{toman(o.total)}</b></Link></li>)}</ul>)}
      {tab === "payments" && <ul className="space-y-2">{orders.filter((o) => o.payment_status === "paid").map((o) => <li key={o.id} className="flex justify-between rounded-xl border p-4 text-sm"><span>سفارش {num(o.order_number)} — {jdate(o.created_at)}</span><span className="flex items-center gap-4"><b>{toman(o.total)}</b><Link to={`/order/${o.id}/invoice`} className="text-brand">فاکتور</Link></span></li>)}{!orders.some((o) => o.payment_status === "paid") && <p className="text-zinc-500">پرداخت موفقی ثبت نشده است.</p>}</ul>}
      {tab === "profile" && <form className="max-w-md space-y-3" onSubmit={async (e) => { e.preventDefault(); const { error } = await supabase.from("profiles").update(prof).eq("id", user.id); toast(error ? "ذخیره نشد" : "پروفایل ذخیره شد"); }}>
        <label className="block text-sm font-bold">نام<I value={prof.full_name} onChange={(e) => setProf({ ...prof, full_name: e.target.value })} /></label>
        <label className="block text-sm font-bold">موبایل<I dir="ltr" value={prof.mobile} onChange={(e) => setProf({ ...prof, mobile: faDigitsToEn(e.target.value) })} /></label>
        <p className="text-xs text-zinc-500" dir="ltr">{user.email}</p><button className="rounded-xl bg-brand px-6 py-2.5 font-bold text-white">ذخیره</button></form>}
      {tab === "addresses" && <div className="grid gap-6 md:grid-cols-2"><ul className="space-y-2">{addrs.map((a) => <li key={a.id} className="flex justify-between gap-3 rounded-xl border p-4 text-sm"><span><b>{a.recipient}</b> — {a.mobile}<br />{a.province}، {a.city}، {a.address}<br />{num(a.postal_code)}</span><button className="text-red-600" onClick={async () => { await supabase.from("addresses").delete().eq("id", a.id); loadAddr(); }}>حذف</button></li>)}{addrs.length === 0 && <p className="text-zinc-500">آدرسی ذخیره نشده است.</p>}</ul>
        <form className="space-y-2 rounded-2xl border p-4" onSubmit={async (e) => { e.preventDefault(); if (!/^09\d{9}$/.test(na.mobile) || !/^\d{10}$/.test(na.postal_code)) return toast("موبایل یا کد پستی نامعتبر است"); const { error } = await supabase.from("addresses").insert({ ...na, user_id: user.id }); if (error) toast("ذخیره نشد"); else { setNa({ recipient: "", mobile: "", province: "", city: "", address: "", postal_code: "" }); loadAddr(); } }}>
          <h2 className="font-bold">افزودن آدرس</h2>{(["recipient:نام گیرنده", "mobile:موبایل", "province:استان", "city:شهر", "address:آدرس", "postal_code:کد پستی"] as const).map((x) => { const [k, l] = x.split(":"); return <I key={k} required placeholder={l} aria-label={l} value={na[k as keyof typeof na]} onChange={(e) => setNa({ ...na, [k]: k === "mobile" || k === "postal_code" ? faDigitsToEn(e.target.value) : e.target.value })} />; })}<button className="rounded-xl bg-ink px-5 py-2 text-sm font-bold text-white">ذخیره آدرس</button></form></div>}
      {tab === "password" && <form className="max-w-md space-y-3" onSubmit={async (e) => { e.preventDefault(); if (pw.length < 8) return toast("حداقل ۸ نویسه"); const { error } = await supabase.auth.updateUser({ password: pw }); toast(error ? "تغییر نکرد" : "گذرواژه تغییر کرد"); setPw(""); }}><I type="password" dir="ltr" placeholder="گذرواژه جدید" aria-label="گذرواژه جدید" value={pw} onChange={(e) => setPw(e.target.value)} /><button className="rounded-xl bg-brand px-6 py-2.5 font-bold text-white">تغییر گذرواژه</button></form>}
    </div>);
}
