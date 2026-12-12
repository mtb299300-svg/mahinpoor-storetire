import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { SlidersHorizontal, X } from "lucide-react";
import { useCatalog } from "@/hooks/useCatalog";
import ProductCard from "@/components/shop/ProductCard";
import QuickView from "@/components/shop/QuickView";
import Seo from "@/components/shop/Seo";
import { effPrice, type Kind, type Product } from "@/lib/types";
import { num, toman } from "@/lib/format";
import { ErrorBox, Skeleton } from "./Home";

const uniq = <T,>(a: (T | null | undefined)[]) => [...new Set(a.filter((x) => x !== null && x !== undefined && x !== "") as T[])].sort((x, y) => (typeof x === "number" ? (x as number) - (y as number) : String(x).localeCompare(String(y), "fa")));
const SORTS = [["best", "پرفروش‌ترین"], ["new", "جدیدترین"], ["cheap", "ارزان‌ترین"], ["exp", "گران‌ترین"]] as const;

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return <fieldset className="border-b py-4 last:border-0"><legend className="mb-3 float-start w-full text-sm font-bold">{title}</legend><div className="clear-both space-y-2">{children}</div></fieldset>;
}
function Checks({ opts, sel, onToggle, fa }: { opts: (string | number)[]; sel: string[]; onToggle: (v: string) => void; fa?: boolean }) {
  return <div className="max-h-44 space-y-1.5 overflow-y-auto">{opts.map((o) => (
    <label key={o} className="flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[#FF6B00]" checked={sel.includes(String(o))} onChange={() => onToggle(String(o))} />{fa && typeof o === "number" ? num(o) : o}</label>))}</div>;
}

export default function Listing({ kind, q }: { kind?: Kind; q?: boolean }) {
  const { products, error } = useCatalog(); const [sp, setSp] = useSearchParams();
  const [quick, setQuick] = useState<Product | null>(null); const [drawer, setDrawer] = useState(false);
  const base = useMemo(() => {
    let l = products ?? []; if (kind) l = l.filter((p) => p.kind === kind);
    if (q) { const t = (sp.get("q") ?? "").toLowerCase().replace(/\s/g, ""); l = l.filter((p) => (p.title + p.brand.name + p.spec.size_label + p.model).toLowerCase().replace(/\s/g, "").includes(t)); }
    return l;
  }, [products, kind, q, sp]);
  const get = (k: string) => sp.getAll(k).flatMap((v) => v.split("|")).filter(Boolean);
  const toggle = (k: string) => (v: string) => { const cur = get(k); const n = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]; const s = new URLSearchParams(sp); if (n.length) s.set(k, n.join("|")); else s.delete(k); setSp(s, { replace: true }); };
  const setOne = (k: string, v: string) => { const s = new URLSearchParams(sp); v ? s.set(k, v) : s.delete(k); setSp(s, { replace: true }); };
  const maxP = Math.max(1, ...base.map(effPrice)); const priceMax = Number(sp.get("pmax") || maxP);
  const filtered = useMemo(() => {
    const F = (k: string, fn: (p: Product) => unknown) => { const v = get(k); return (p: Product) => !v.length || v.includes(String(fn(p))); };
    const fs = [F("brand", (p) => p.brand.name), F("width", (p) => p.spec.width), F("aspect", (p) => p.spec.aspect_ratio), F("rim", (p) => p.spec.rim_diameter), F("country", (p) => p.spec.country),
      F("season", (p) => p.spec.season), F("size", (p) => p.spec.size_label), F("vehicle", (p) => p.spec.vehicle_type), F("position", (p) => p.spec.position), F("load", (p) => p.spec.load_index), F("speed", (p) => p.spec.speed_rating), F("usage", (p) => p.spec.usage_type)];
    let l = base.filter((p) => fs.every((f) => f(p)) && effPrice(p) <= priceMax);
    if (sp.get("stock") === "1") l = l.filter((p) => p.stock > 0);
    const s = sp.get("sort") ?? "best";
    return l.slice().sort((a, b) => s === "cheap" ? effPrice(a) - effPrice(b) : s === "exp" ? effPrice(b) - effPrice(a) : s === "new" ? +new Date(b.created_at) - +new Date(a.created_at) : b.sold_count - a.sold_count);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, sp, priceMax]);
  const title = q ? `نتایج جستجو: ${sp.get("q") ?? ""}` : kind === "truck" ? "لاستیک خودروهای سنگین" : kind === "passenger" ? "لاستیک خودروهای سواری" : "همه لاستیک‌ها";
  const col = (fn: (p: Product) => string | number | null | undefined) => uniq(base.map(fn));
  const sidebar = (
    <div>
      <Group title="برند"><Checks opts={col((p) => p.brand.name)} sel={get("brand")} onToggle={toggle("brand")} /></Group>
      {kind !== "truck" && <>
        <Group title="عرض لاستیک"><Checks fa opts={col((p) => p.spec.width)} sel={get("width")} onToggle={toggle("width")} /></Group>
        <Group title="پروفیل (فاق)"><Checks fa opts={col((p) => p.spec.aspect_ratio)} sel={get("aspect")} onToggle={toggle("aspect")} /></Group>
        <Group title="قطر رینگ"><Checks fa opts={col((p) => p.spec.rim_diameter)} sel={get("rim")} onToggle={toggle("rim")} /></Group>
        <Group title="فصل / نوع کاربری"><Checks opts={col((p) => p.spec.season)} sel={get("season")} onToggle={toggle("season")} /></Group>
        <Group title="نوع خودرو"><Checks opts={col((p) => p.spec.vehicle_type)} sel={get("vehicle")} onToggle={toggle("vehicle")} /></Group></>}
      {kind === "truck" && <>
        <Group title="سایز لاستیک"><Checks opts={col((p) => p.spec.size_label)} sel={get("size")} onToggle={toggle("size")} /></Group>
        <Group title="نوع وسیله نقلیه"><Checks opts={col((p) => p.spec.vehicle_type)} sel={get("vehicle")} onToggle={toggle("vehicle")} /></Group>
        <Group title="موقعیت نصب"><Checks opts={col((p) => p.spec.position)} sel={get("position")} onToggle={toggle("position")} /></Group>
        <Group title="شاخص بار"><Checks opts={col((p) => p.spec.load_index)} sel={get("load")} onToggle={toggle("load")} /></Group>
        <Group title="رده سرعت"><Checks opts={col((p) => p.spec.speed_rating)} sel={get("speed")} onToggle={toggle("speed")} /></Group>
        <Group title="نوع کاربری"><Checks opts={col((p) => p.spec.usage_type)} sel={get("usage")} onToggle={toggle("usage")} /></Group></>}
      <Group title="کشور سازنده"><Checks opts={col((p) => p.spec.country)} sel={get("country")} onToggle={toggle("country")} /></Group>
      <Group title="محدوده قیمت"><input type="range" min={0} max={maxP} step={100000} value={priceMax} onChange={(e) => setOne("pmax", e.target.value === String(maxP) ? "" : e.target.value)} className="w-full accent-[#FF6B00]" aria-label="حداکثر قیمت" /><p className="text-xs text-zinc-500">تا {toman(priceMax)}</p></Group>
      <Group title="موجودی"><label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[#FF6B00]" checked={sp.get("stock") === "1"} onChange={(e) => setOne("stock", e.target.checked ? "1" : "")} />فقط کالاهای موجود</label></Group>
      <button onClick={() => setSp(new URLSearchParams(), { replace: true })} className="mt-3 w-full rounded-xl border py-2 text-sm font-bold hover:border-brand hover:text-brand">پاک کردن فیلترها</button>
    </div>);
  return (
    <div className="container-x py-8">
      <Seo title={title} desc={`خرید آنلاین ${title} با بهترین قیمت و ضمانت اصالت`} />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-bold md:text-3xl">{title}</h1><p className="text-sm text-zinc-500">{num(filtered.length)} محصول</p></div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold lg:hidden" onClick={() => setDrawer(true)}><SlidersHorizontal className="h-4 w-4" />فیلترها</button>
          <select aria-label="مرتب‌سازی" value={sp.get("sort") ?? "best"} onChange={(e) => setOne("sort", e.target.value)} className="h-11 rounded-xl border bg-white px-3 text-sm font-bold">{SORTS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
        </div></div>
      <div className="grid gap-8 lg:grid-cols-[17rem_1fr]">
        <aside className="hidden self-start rounded-2xl border p-5 lg:sticky lg:top-36 lg:block">{sidebar}</aside>
        <div className="grid grid-cols-2 gap-3 md:gap-5 xl:grid-cols-3">
          {error ? <ErrorBox msg={error} /> : !products ? <Skeleton n={6} /> : filtered.length === 0 ? <div className="col-span-full rounded-2xl bg-mist p-12 text-center"><p className="font-bold">محصولی با این فیلترها پیدا نشد.</p><button onClick={() => setSp(new URLSearchParams())} className="mt-4 rounded-xl bg-ink px-5 py-2 text-sm font-bold text-white">حذف فیلترها</button></div> : filtered.map((p) => <ProductCard key={p.id} p={p} onQuick={setQuick} />)}
        </div>
      </div>
      {drawer && <div className="fixed inset-0 z-[65] lg:hidden"><div className="absolute inset-0 bg-black/50" onClick={() => setDrawer(false)} /><div className="absolute inset-y-0 end-0 flex w-80 max-w-full flex-col bg-white"><div className="flex items-center justify-between border-b p-4 font-bold">فیلترها<button onClick={() => setDrawer(false)} aria-label="بستن"><X /></button></div><div className="flex-1 overflow-y-auto px-4">{sidebar}</div><div className="border-t p-4"><button onClick={() => setDrawer(false)} className="w-full rounded-xl bg-brand py-3 font-bold text-white">نمایش {num(filtered.length)} محصول</button></div></div></div>}
      <QuickView p={quick} onClose={() => setQuick(null)} />
    </div>);
}
