import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BadgeCheck, Minus, Plus, ShieldCheck, Truck } from "lucide-react";
import { useCatalog } from "@/hooks/useCatalog";
import { useApp } from "@/context/AppContext";
import ProductCard, { Stars, Stock } from "@/components/shop/ProductCard";
import Seo from "@/components/shop/Seo";
import { discountPct, effPrice } from "@/lib/types";
import { dotToText, num, toman } from "@/lib/format";
import { Skeleton } from "./Home";

export default function ProductPage() {
  const { slug } = useParams(); const { products } = useCatalog(); const { add, toast } = useApp(); const nav = useNavigate();
  const [img, setImg] = useState(0); const [qty, setQty] = useState(1);
  if (!products) return <div className="container-x grid gap-4 py-10 md:grid-cols-2"><Skeleton n={2} /></div>;
  const p = products.find((x) => x.slug === slug);
  if (!p) return <div className="container-x py-24 text-center"><h1 className="text-2xl font-bold">محصول پیدا نشد</h1><Link to="/" className="mt-4 inline-block text-brand">بازگشت به خانه</Link></div>;
  const s = p.spec; const d = discountPct(p);
  const related = products.filter((x) => x.kind === p.kind && x.id !== p.id).sort((a, b) => Number(b.spec.size_label === s.size_label) - Number(a.spec.size_label === s.size_label)).slice(0, 4);
  const rows: [string, string][] = [["برند", p.brand.name], ["مدل", p.model ?? "—"], ["سایز", s.size_label], ["عرض", s.width ? `${num(s.width)} میلی‌متر` : "—"], ["پروفیل (فاق)", s.aspect_ratio ? `${num(s.aspect_ratio)}٪` : "—"], ["قطر رینگ", s.rim_diameter ? `${num(s.rim_diameter)} اینچ` : "—"], ["شاخص بار", s.load_index ?? "—"], ["رده سرعت", s.speed_rating ?? "—"], ["کشور سازنده", s.country ?? "—"], ["تاریخ تولید (DOT)", `${s.dot_date ?? "—"} — ${dotToText(s.dot_date)}`], ["نوع خودرو", s.vehicle_type ?? "—"], ...(s.position ? [["موقعیت نصب", s.position] as [string, string]] : []), ...(s.season ? [["فصل", s.season] as [string, string]] : []), ...(s.usage_type ? [["نوع کاربری", s.usage_type] as [string, string]] : [])];
  const ld = { "@context": "https://schema.org", "@type": "Product", name: p.title, brand: p.brand.name, image: p.images, offers: { "@type": "Offer", priceCurrency: "IRT", price: effPrice(p), availability: p.stock > 0 ? "InStock" : "OutOfStock" } };
  return (
    <div className="container-x py-8">
      <Seo title={p.title} desc={`خرید ${p.title} با ضمانت اصالت و ارسال سریع`} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <nav className="mb-6 text-xs text-zinc-500" aria-label="مسیر"><Link to="/">خانه</Link> / <Link to={p.kind === "truck" ? "/truck-tires" : "/passenger-tires"}>{p.kind === "truck" ? "لاستیک سنگین" : "لاستیک سواری"}</Link> / {p.brand.name}</nav>
      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-ink"><img src={p.images[img]} alt={p.title} className="h-full w-full object-cover" />{d > 0 && <span className="absolute start-4 top-4 rounded-full bg-brand px-3 py-1 text-sm font-bold text-white">{num(d)}٪ تخفیف</span>}</div>
          <div className="mt-3 flex gap-3">{p.images.map((u, i) => <button key={u} onClick={() => setImg(i)} aria-label={`تصویر ${num(i + 1)}`} className={`h-20 w-24 overflow-hidden rounded-xl border-2 ${i === img ? "border-brand" : "border-transparent"}`}><img src={u} alt="" className="h-full w-full object-cover" /></button>)}</div>
        </div>
        <div className="space-y-5">
          <div className="flex items-center gap-3 text-sm"><Link to={`/brands`} className="rounded-lg bg-mist px-3 py-1 font-bold">{p.brand.name}</Link><Stars v={p.rating} /><span className="text-zinc-500">{num(p.sold_count)} فروش</span></div>
          <h1 className="text-2xl font-bold leading-10">{p.title}</h1>
          <div className="grid grid-cols-3 gap-2 text-center text-xs">{[["سایز", s.size_label], ["شاخص بار", s.load_index], ["رده سرعت", s.speed_rating]].map(([a, b]) => <div key={a} className="rounded-xl bg-mist p-3"><div className="text-zinc-500">{a}</div><div className="mt-1 text-base font-bold" dir="ltr">{b ?? "—"}</div></div>)}</div>
          <div className="rounded-3xl bg-ink p-6 text-white shadow-xl">
            <div className="flex items-center justify-between"><Stock p={p} /><span className="text-xs text-zinc-400">DOT {s.dot_date}</span></div>
            <div className="mt-3">{p.sale_price && <div className="text-sm text-zinc-400 line-through">{toman(p.price)}</div>}<div className="text-3xl font-bold text-brand">{toman(effPrice(p))}</div><div className="text-xs text-zinc-400">قیمت هر حلقه لاستیک</div></div>
            <div className="mt-5 flex gap-3">
              <div className="flex items-center rounded-xl bg-white/10"><button aria-label="کم" onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid h-12 w-11 place-items-center"><Minus className="h-4 w-4" /></button><span className="w-8 text-center font-bold">{num(qty)}</span><button aria-label="زیاد" onClick={() => setQty((q) => Math.min(p.stock, q + 1))} className="grid h-12 w-11 place-items-center"><Plus className="h-4 w-4" /></button></div>
              <button disabled={p.stock <= 0} onClick={() => { const e = add(p, qty); if (e) toast(e); }} className="h-12 flex-1 rounded-xl bg-brand font-bold transition hover:bg-brand-dark disabled:bg-zinc-600">{p.stock <= 0 ? "ناموجود" : "افزودن به سبد خرید"}</button>
              <button disabled={p.stock <= 0} onClick={() => { const e = add(p, qty); if (e) toast(e); else nav("/checkout"); }} className="hidden h-12 rounded-xl border border-white/20 px-4 text-sm font-bold hover:bg-white/10 sm:block">خرید سریع</button>
            </div>
            <div className="mt-5 flex flex-wrap gap-4 text-xs text-zinc-300"><span className="flex items-center gap-1"><BadgeCheck className="h-4 w-4 text-brand" />ضمانت اصالت</span><span className="flex items-center gap-1"><Truck className="h-4 w-4 text-brand" />ارسال سریع</span><span className="flex items-center gap-1"><ShieldCheck className="h-4 w-4 text-brand" />پرداخت امن</span></div>
          </div>
        </div>
      </div>
      <div className="mt-14 grid gap-8 lg:grid-cols-2">
        <section><h2 className="mb-4 text-xl font-bold">توضیحات</h2><p className="leading-9 text-zinc-700">{p.description}</p></section>
        <section><h2 className="mb-4 text-xl font-bold">مشخصات فنی</h2><table className="w-full overflow-hidden rounded-2xl text-sm"><tbody>{rows.map(([a, b], i) => <tr key={a} className={i % 2 ? "" : "bg-mist"}><th className="w-2/5 p-3 text-start font-normal text-zinc-500">{a}</th><td className="p-3 font-bold">{b}</td></tr>)}</tbody></table></section>
      </div>
      <section className="mt-16"><h2 className="mb-6 text-xl font-bold">محصولات مرتبط</h2><div className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div></section>
    </div>);
}
