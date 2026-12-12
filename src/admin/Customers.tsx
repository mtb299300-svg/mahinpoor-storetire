import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/context/AppContext";
import { jdate, num, toman } from "@/lib/format";
import { STATUS_FA } from "@/lib/types";

interface P { id: string; full_name: string | null; mobile: string | null; is_blocked: boolean; created_at: string }
export default function Customers() {
  const { toast } = useApp(); const [rows, setRows] = useState<P[]>([]); const [tot, setTot] = useState<Record<string, { n: number; sum: number }>>({}); const [q, setQ] = useState("");
  const [sel, setSel] = useState<P | null>(null); const [orders, setOrders] = useState<{ id: string; order_number: number; status: string; total: number; created_at: string }[]>([]);
  const load = async () => { const [a, b] = await Promise.all([supabase.from("profiles").select("*").order("created_at", { ascending: false }), supabase.from("orders").select("user_id,total,payment_status")]); setRows((a.data ?? []) as P[]); const t: Record<string, { n: number; sum: number }> = {}; (b.data ?? []).forEach((o) => { const x = (t[o.user_id] ??= { n: 0, sum: 0 }); x.n++; if (o.payment_status === "paid") x.sum += o.total; }); setTot(t); };
  useEffect(() => { load(); }, []);
  const open = async (p: P) => { setSel(p); const { data } = await supabase.from("orders").select("id,order_number,status,total,created_at").eq("user_id", p.id).order("created_at", { ascending: false }); setOrders(data ?? []); };
  const block = async (p: P) => { const { error } = await supabase.from("profiles").update({ is_blocked: !p.is_blocked }).eq("id", p.id); toast(error ? error.message : p.is_blocked ? "حساب فعال شد" : "حساب مسدود شد"); load(); setSel(null); };
  const shown = rows.filter((p) => !q || (p.full_name ?? "").includes(q) || (p.mobile ?? "").includes(q));
  return (<div><div className="mb-4 flex items-center justify-between"><h1 className="text-xl font-bold">مشتریان ({num(rows.length)})</h1><input aria-label="جستجو" placeholder="نام یا موبایل" value={q} onChange={(e) => setQ(e.target.value)} className="h-10 rounded-xl border px-3 text-sm" /></div>
    <div className="overflow-x-auto rounded-2xl bg-white"><table className="w-full text-sm"><tbody>{shown.map((p) => <tr key={p.id} onClick={() => open(p)} className="cursor-pointer border-t first:border-0 hover:bg-mist"><td className="p-3 font-bold">{p.full_name ?? "—"}</td><td className="p-3" dir="ltr">{p.mobile ?? "—"}</td><td className="p-3 text-zinc-500">{jdate(p.created_at)}</td><td className="p-3">{num(tot[p.id]?.n ?? 0)} سفارش</td><td className="p-3 font-bold">{toman(tot[p.id]?.sum ?? 0)}</td><td className="p-3">{p.is_blocked && <span className="text-red-600">مسدود</span>}</td></tr>)}</tbody></table></div>
    {sel && <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4"><div className="max-h-[85vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-2xl bg-white p-6"><h2 className="font-bold">{sel.full_name}</h2><p className="text-sm" dir="ltr">{sel.mobile}</p>
      <ul className="space-y-1 text-sm">{orders.map((o) => <li key={o.id} className="flex justify-between rounded-lg bg-mist p-2"><span>{num(o.order_number)} — {STATUS_FA[o.status]}</span><b>{toman(o.total)}</b></li>)}{orders.length === 0 && <li className="text-zinc-500">سفارشی ندارد</li>}</ul>
      <div className="flex gap-2"><button onClick={() => block(sel)} className="rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white">{sel.is_blocked ? "رفع مسدودی" : "مسدود کردن حساب"}</button><button onClick={() => setSel(null)} className="rounded-xl border px-4 py-2 text-sm">بستن</button></div></div></div>}</div>);
}
