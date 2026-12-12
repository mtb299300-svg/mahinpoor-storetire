import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { supabase } from "@/lib/supabase";
import { num, toman } from "@/lib/format";

interface Stats { total_sales: number; orders: number; pending: number; completed: number; customers: number; products: number; low_stock: number; daily: { d: string; v: number }[]; monthly: { d: string; v: number }[] }
export default function Dashboard() {
  const [s, setS] = useState<Stats | null>(null); const [err, setErr] = useState(""); const [range, setRange] = useState<"day" | "week" | "month" | "year">("day");
  useEffect(() => { supabase.rpc("admin_stats").then(({ data, error }) => error ? setErr(error.message) : setS(data as Stats)); }, []);
  if (err) return <p className="text-red-600">{err}</p>; if (!s) return <p>در حال بارگذاری…</p>;
  const weekly = Array.from({ length: Math.ceil(s.daily.length / 7) }, (_, i) => ({ d: `هفته ${num(i + 1)}`, v: s.daily.slice(i * 7, i * 7 + 7).reduce((a, x) => a + x.v, 0) }));
  const yearly = [{ d: "۱۲ ماه اخیر", v: s.monthly.reduce((a, x) => a + x.v, 0) }];
  const data = range === "day" ? s.daily.map((x) => ({ d: x.d.slice(5), v: x.v })) : range === "week" ? weekly : range === "month" ? s.monthly : yearly;
  const cards: [string, string][] = [["مجموع فروش", toman(s.total_sales)], ["کل سفارش‌ها", num(s.orders)], ["سفارش‌های در جریان", num(s.pending)], ["تکمیل‌شده", num(s.completed)], ["مشتریان", num(s.customers)], ["محصولات", num(s.products)], ["کم‌موجودی", num(s.low_stock)]];
  return (<div className="space-y-6"><h1 className="text-xl font-bold">نمای کلی</h1>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{cards.map(([a, b]) => <div key={a} className="rounded-2xl bg-white p-4"><div className="text-xs text-zinc-500">{a}</div><div className="mt-1 text-lg font-bold">{b}</div></div>)}</div>
    <div className="rounded-2xl bg-white p-5"><div className="mb-4 flex items-center justify-between"><h2 className="font-bold">آمار فروش (تومان)</h2><div className="flex gap-1">{([["day", "روزانه"], ["week", "هفتگی"], ["month", "ماهانه"], ["year", "سالانه"]] as const).map(([k, t]) => <button key={k} onClick={() => setRange(k)} className={`rounded-lg px-3 py-1 text-xs font-bold ${range === k ? "bg-ink text-white" : "bg-mist"}`}>{t}</button>)}</div></div>
      <div className="h-72 w-full" dir="ltr"><ResponsiveContainer><BarChart data={data}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="d" fontSize={11} /><YAxis fontSize={11} tickFormatter={(v) => num(Math.round(v / 1e6)) + "M"} /><Tooltip formatter={(v) => toman(Number(v))} /><Bar dataKey="v" fill="#FF6B00" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div></div></div>);
}
