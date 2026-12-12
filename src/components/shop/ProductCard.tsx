import { Link } from "react-router-dom";
import { Eye, ShoppingCart, Star } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { discountPct, effPrice, type Product } from "@/lib/types";
import { num, toman } from "@/lib/format";

export const Stars = ({ v }: { v: number }) => (
  <span className="inline-flex items-center gap-1 text-xs text-zinc-600" aria-label={`امتیاز ${num(v)} از ۵`}>
    <Star className="h-3.5 w-3.5 fill-brand text-brand" />{num(v.toFixed(1))}
  </span>
);
export const Stock = ({ p }: { p: Product }) =>
  p.stock <= 0 ? <span className="text-xs font-bold text-red-600">ناموجود</span>
  : p.stock <= p.low_threshold ? <span className="text-xs font-bold text-amber-600">تنها {num(p.stock)} عدد باقی مانده</span>
  : <span className="text-xs font-bold text-emerald-600">موجود در انبار</span>;

export default function ProductCard({ p, onQuick }: { p: Product; onQuick?: (p: Product) => void }) {
  const { add, toast } = useApp();
  const d = discountPct(p);
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition hover:-translate-y-1 hover:border-brand/40 hover:shadow-xl">
      {d > 0 && <span className="absolute start-3 top-3 z-10 rounded-full bg-brand px-2.5 py-0.5 text-xs font-bold text-white">{num(d)}٪ تخفیف</span>}
      <Link to={`/product/${p.slug}`} className={`relative block aspect-[4/3] overflow-hidden ${p.kind === "truck" ? "bg-white" : "bg-ink"}`}>
        <img src={p.images[0]} alt={p.title} loading="lazy" decoding="async" className={`h-full w-full transition duration-500 group-hover:scale-105 ${p.kind === "truck" ? "object-contain p-2" : "object-cover opacity-90 group-hover:opacity-100"}`} />
        <span className="absolute bottom-3 end-3 rounded-lg bg-black/70 px-2 py-1 text-xs font-bold text-white backdrop-blur" dir="ltr">{p.spec.size_label}</span>
      </Link>
      {onQuick && (
        <button onClick={() => onQuick(p)} aria-label="مشاهده سریع" className="absolute end-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-ink opacity-0 shadow transition hover:bg-brand hover:text-white group-hover:opacity-100 focus-visible:opacity-100 max-md:opacity-100">
          <Eye className="h-4 w-4" />
        </button>
      )}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center justify-between text-xs text-zinc-500">
          <span className="font-bold text-steel">{p.brand.name}</span><Stars v={p.rating} />
        </div>
        <Link to={`/product/${p.slug}`} className="line-clamp-2 min-h-[3.2rem] text-sm font-bold leading-7 hover:text-brand">{p.title}</Link>
        <div className="text-xs text-zinc-500">{p.kind === "passenger" ? "خودروی سواری" : "خودروی سنگین"}{p.spec.vehicle_type ? ` · ${p.spec.vehicle_type}` : ""}</div>
        <Stock p={p} />
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <div>
            {p.sale_price && <div className="text-xs text-zinc-400 line-through">{toman(p.price)}</div>}
            <div className="text-base font-bold text-ink">{toman(effPrice(p))}</div>
          </div>
          <button disabled={p.stock <= 0} onClick={() => { const e = add(p); if (e) toast(e); }} aria-label="افزودن به سبد خرید"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ink text-white transition hover:bg-brand disabled:cursor-not-allowed disabled:bg-zinc-300">
            <ShoppingCart className="h-5 w-5" />
          </button>
        </div>
      </div>
    </article>
  );
}
