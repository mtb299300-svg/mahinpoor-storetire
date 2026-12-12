import { Link } from "react-router-dom";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useApp } from "@/context/AppContext";
import { effPrice, type Product } from "@/lib/types";
import { toman } from "@/lib/format";
import { Stars, Stock } from "./ProductCard";

export default function QuickView({ p, onClose }: { p: Product | null; onClose: () => void }) {
  const { add, toast } = useApp();
  return (
    <Dialog open={!!p} onOpenChange={(o) => !o && onClose()}>
      <DialogContent dir="rtl" className="max-w-2xl overflow-hidden p-0">
        {p && (
          <div className="grid md:grid-cols-2">
            <img src={p.images[0]} alt={p.title} className="h-56 w-full object-cover md:h-full" />
            <div className="space-y-3 p-6">
              <DialogTitle className="text-lg leading-8">{p.title}</DialogTitle>
              <DialogDescription className="sr-only">مشاهده سریع محصول</DialogDescription>
              <div className="flex items-center gap-3 text-sm"><span className="font-bold">{p.brand.name}</span><Stars v={p.rating} /></div>
              <dl className="grid grid-cols-2 gap-2 rounded-xl bg-mist p-3 text-xs">
                <dt className="text-zinc-500">سایز</dt><dd dir="ltr" className="text-end font-bold">{p.spec.size_label}</dd>
                <dt className="text-zinc-500">شاخص بار / سرعت</dt><dd className="text-end font-bold" dir="ltr">{p.spec.load_index} / {p.spec.speed_rating}</dd>
                <dt className="text-zinc-500">کشور سازنده</dt><dd className="text-end font-bold">{p.spec.country}</dd>
              </dl>
              <Stock p={p} />
              <div className="text-xl font-bold">{toman(effPrice(p))}</div>
              <div className="flex gap-2">
                <button disabled={p.stock <= 0} onClick={() => { const e = add(p); if (e) toast(e); else onClose(); }} className="flex-1 rounded-xl bg-brand py-3 font-bold text-white transition hover:bg-brand-dark disabled:bg-zinc-300">افزودن به سبد</button>
                <Link onClick={onClose} to={`/product/${p.slug}`} className="rounded-xl border px-4 py-3 text-sm font-bold hover:border-brand hover:text-brand">جزئیات</Link>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
