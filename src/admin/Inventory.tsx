import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/context/AppContext";
import { jdate, num } from "@/lib/format";

interface Row { product_id: string; quantity: number; low_stock_threshold: number; products: { title: string } }
interface Tx { id: number; delta: number; reason: string; balance_after: number; created_at: string; products: { title: string } }
export default function Inventory() {
  const { toast } = useApp(); const [rows, setRows] = useState<Row[]>([]); const [tx, setTx] = useState<Tx[]>([]); const [low, setLow] = useState(false);
  const load = async () => {
    const a = await supabase.from("inventory").select("product_id,quantity,low_stock_threshold,products(title)").order("quantity"); setRows((a.data ?? []) as unknown as Row[]);
    const b = await supabase.from("inventory_transactions").select("id,delta,reason,balance_after,created_at,products(title)").order("created_at", { ascending: false }).limit(40); setTx((b.data ?? []) as unknown as Tx[]);
  };
  useEffect(() => { load(); }, []);
  const adjust = async (r: Row) => { const v = prompt(`تغییر موجودی «${r.products.title}» (عدد مثبت = افزایش، منفی = کاهش)`); if (!v) return; const d = parseInt(v, 10); if (!d) return toast("عدد نامعتبر"); const { error } = await supabase.rpc("admin_adjust_stock", { p_product: r.product_id, p_delta: d, p_reason: "manual" }); toast(error ? error.message : "موجودی به‌روز شد"); load(); };
  const shown = rows.filter((r) => !low || r.quantity <= r.low_stock_threshold);
  return (<div className="space-y-6"><div className="flex items-center justify-between"><h1 className="text-xl font-bold">موجودی انبار</h1><label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-[#FF6B00]" checked={low} onChange={(e) => setLow(e.target.checked)} />فقط کم‌موجود / ناموجود</label></div>
    <div className="overflow-x-auto rounded-2xl bg-white"><table className="w-full text-sm"><tbody>{shown.map((r) => <tr key={r.product_id} className="border-t first:border-0"><td className="p-3">{r.products.title}</td><td className={`p-3 font-bold ${r.quantity === 0 ? "text-red-600" : r.quantity <= r.low_stock_threshold ? "text-amber-600" : ""}`}>{r.quantity === 0 ? "ناموجود" : num(r.quantity)}{r.quantity > 0 && r.quantity <= r.low_stock_threshold && " (کم‌موجود)"}</td><td className="p-3 text-end"><button onClick={() => adjust(r)} className="font-bold text-brand">تغییر موجودی</button></td></tr>)}</tbody></table></div>
    <div><h2 className="mb-2 font-bold">تاریخچه موجودی</h2><div className="overflow-x-auto rounded-2xl bg-white"><table className="w-full text-sm"><tbody>{tx.map((t) => <tr key={t.id} className="border-t first:border-0"><td className="p-3">{t.products?.title}</td><td className={`p-3 font-bold ${t.delta < 0 ? "text-red-600" : "text-emerald-600"}`} dir="ltr">{t.delta > 0 ? "+" : ""}{num(t.delta)}</td><td className="p-3">{t.reason === "sale" ? "فروش" : t.reason}</td><td className="p-3">باقی‌مانده {num(t.balance_after)}</td><td className="p-3 text-zinc-500">{jdate(t.created_at, true)}</td></tr>)}</tbody></table></div></div></div>);
}
