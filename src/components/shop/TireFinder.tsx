import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Car, Search, Truck } from "lucide-react";
import type { Product } from "@/lib/types";
import { num } from "@/lib/format";

const uniq = (a: (string | number | null | undefined)[]) => [...new Set(a.filter((x) => x !== null && x !== undefined && x !== "") as (string | number)[])].sort((x, y) => (typeof x === "number" ? x - (y as number) : String(x).localeCompare(String(y), "fa")));
function Sel({ label, value, onChange, opts, fa }: { label: string; value: string; onChange: (v: string) => void; opts: (string | number)[]; fa?: boolean }) {
  return (
    <label className="block text-xs font-bold text-zinc-300">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} className="mt-1.5 h-12 w-full rounded-xl border border-white/10 bg-white px-3 text-sm font-normal text-ink transition focus:border-brand">
        <option value="">همه</option>
        {opts.map((o) => <option key={o} value={o}>{fa && typeof o === "number" ? num(o) : o}</option>)}
      </select>
    </label>
  );
}
export default function TireFinder({ products }: { products: Product[] }) {
  const nav = useNavigate();
  const [tab, setTab] = useState<"passenger" | "truck">("passenger");
  const [f, setF] = useState<Record<string, string>>({});
  const set = (k: string) => (v: string) => setF((s) => ({ ...s, [k]: v }));
  const list = useMemo(() => products.filter((p) => p.kind === tab), [products, tab]);
  const go = () => {
    const q = new URLSearchParams(); Object.entries(f).forEach(([k, v]) => v && q.set(k, v));
    nav(`/${tab === "passenger" ? "passenger" : "truck"}-tires?${q}`);
  };
  const tabs = [["passenger", "لاستیک خودروهای سواری", Car], ["truck", "لاستیک خودروهای سنگین", Truck]] as const;
  return (
    <section id="finder" aria-label="جستجوی هوشمند لاستیک" className="container-x relative z-10 -mt-16">
      <div className="overflow-hidden rounded-3xl bg-steel shadow-2xl ring-1 ring-white/10">
        <div role="tablist" className="grid grid-cols-2 bg-ink">
          {tabs.map(([k, label, Icon]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setF({}); }}
              className={`flex items-center justify-center gap-2 border-b-2 py-4 text-sm font-bold transition md:text-base ${tab === k ? "border-brand bg-steel text-white" : "border-transparent text-zinc-400 hover:text-white"}`}>
              <Icon className="h-5 w-5" />{label}
            </button>
          ))}
        </div>
        <div className="p-5 md:p-8">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-bold text-white md:text-2xl">لاستیک مناسب خودروی خود را پیدا کنید</h2>
            <p className="text-xs text-zinc-400">نمونه سایز: <span dir="ltr" className="font-bold text-brand">205/55R16</span></p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {tab === "passenger" ? (<>
              <Sel label="عرض لاستیک" value={f.width ?? ""} onChange={set("width")} opts={uniq(list.map((p) => p.spec.width))} fa />
              <Sel label="فاق لاستیک" value={f.aspect ?? ""} onChange={set("aspect")} opts={uniq(list.map((p) => p.spec.aspect_ratio))} fa />
              <Sel label="قطر رینگ" value={f.rim ?? ""} onChange={set("rim")} opts={uniq(list.map((p) => p.spec.rim_diameter))} fa />
              <Sel label="برند" value={f.brand ?? ""} onChange={set("brand")} opts={uniq(list.map((p) => p.brand.name))} />
              <Sel label="نوع خودرو" value={f.vehicle ?? ""} onChange={set("vehicle")} opts={uniq(list.map((p) => p.spec.vehicle_type))} />
            </>) : (<>
              <Sel label="نوع وسیله نقلیه" value={f.vehicle ?? ""} onChange={set("vehicle")} opts={["کامیون", "کشنده", "تریلی", "اتوبوس"]} />
              <Sel label="سایز لاستیک" value={f.size ?? ""} onChange={set("size")} opts={uniq(list.map((p) => p.spec.size_label))} />
              <Sel label="موقعیت نصب" value={f.position ?? ""} onChange={set("position")} opts={["محور جلو", "محور عقب", "محور تریلر"]} />
              <Sel label="برند" value={f.brand ?? ""} onChange={set("brand")} opts={uniq(list.map((p) => p.brand.name))} />
              <Sel label="نوع کاربری" value={f.usage ?? ""} onChange={set("usage")} opts={uniq(list.map((p) => p.spec.usage_type))} />
            </>)}
            <button onClick={go} className="flex h-12 items-center justify-center gap-2 self-end rounded-xl bg-brand text-sm font-bold text-white transition hover:bg-brand-dark active:scale-[.98] sm:col-span-2 lg:col-span-1">
              <Search className="h-5 w-5" />جستجوی لاستیک
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
