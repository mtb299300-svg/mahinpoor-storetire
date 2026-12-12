import { Link } from "react-router-dom";
import { Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { useCatalog } from "@/hooks/useCatalog";
import { effPrice } from "@/lib/types";
import { num, toman } from "@/lib/format";
import Seo from "@/components/shop/Seo";

export default function Cart() {
  const { cart, catalog, setQty, remove, subtotal } = useApp(); useCatalog();
  const lines = cart.map((l) => ({ l, p: catalog.get(l.id) })).filter((x) => x.p);
  return (
    <div className="container-x py-10"><Seo title="سبد خرید" />
      <h1 className="mb-8 text-2xl font-bold">سبد خرید</h1>
      {lines.length === 0 ? <div className="rounded-3xl bg-mist p-16 text-center"><ShoppingCart className="mx-auto mb-4 h-14 w-14 text-zinc-300" /><p className="font-bold">سبد خرید شما خالی است</p><Link to="/passenger-tires" className="mt-5 inline-block rounded-xl bg-brand px-6 py-3 font-bold text-white">شروع خرید</Link></div> :
        <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
          <ul className="space-y-3">{lines.map(({ l, p }) => p && (
            <li key={l.id} className="flex flex-col gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center">
              <img src={p.images[0]} alt="" className="h-24 w-32 rounded-xl object-cover" />
              <div className="flex-1"><Link to={`/product/${p.slug}`} className="font-bold hover:text-brand">{p.title}</Link><div className="mt-1 text-sm text-zinc-500">{p.brand.name} · <span dir="ltr">{p.spec.size_label}</span></div><div className="mt-1 text-xs text-zinc-500">موجودی: {num(p.stock)} عدد</div></div>
              <div className="flex items-center gap-2"><button onClick={() => setQty(l.id, l.qty - 1)} className="grid h-9 w-9 place-items-center rounded-lg border" aria-label="کم"><Minus className="h-4 w-4" /></button><span className="w-8 text-center font-bold">{num(l.qty)}</span><button onClick={() => setQty(l.id, l.qty + 1)} className="grid h-9 w-9 place-items-center rounded-lg border" aria-label="زیاد"><Plus className="h-4 w-4" /></button></div>
              <div className="w-40 font-bold sm:text-end">{toman(effPrice(p) * l.qty)}</div>
              <button onClick={() => remove(l.id)} className="text-red-500" aria-label="حذف"><Trash2 className="h-5 w-5" /></button>
            </li>))}</ul>
          <aside className="self-start rounded-2xl bg-ink p-6 text-white lg:sticky lg:top-36"><h2 className="mb-4 font-bold">خلاصه سفارش</h2>
            <div className="flex justify-between py-2 text-sm text-zinc-300"><span>جمع کالاها</span><span>{toman(subtotal)}</span></div>
            <p className="text-xs text-zinc-400">هزینه ارسال و تخفیف در مرحله بعد محاسبه می‌شود.</p>
            <Link to="/checkout" className="mt-5 block rounded-xl bg-brand py-3 text-center font-bold hover:bg-brand-dark">ادامه و ثبت سفارش</Link></aside>
        </div>}
    </div>);
}
