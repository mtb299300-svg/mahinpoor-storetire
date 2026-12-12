import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, BadgeCheck, Boxes, Tag, Truck, Zap } from "lucide-react";
import { useCatalog } from "@/hooks/useCatalog";
import { fetchBrands, fetchPosts } from "@/lib/api";
import type { Brand } from "@/lib/types";
import ProductCard from "@/components/shop/ProductCard";
import QuickView from "@/components/shop/QuickView";
import TireFinder from "@/components/shop/TireFinder";
import Seo from "@/components/shop/Seo";
import type { Product } from "@/lib/types";

export function Skeleton({ n = 4 }: { n?: number }) {
  return <>{Array.from({ length: n }).map((_, i) => <div key={i} className="h-80 animate-pulse rounded-2xl bg-mist" />)}</>;
}
export const ErrorBox = ({ msg }: { msg: string }) => <div className="col-span-full rounded-xl bg-red-50 p-6 text-center text-sm text-red-700">{msg}</div>;

export default function Home() {
  const { products, error } = useCatalog();
  const [brands, setBrands] = useState<Brand[]>([]); const [posts, setPosts] = useState<{ slug: string; title: string; excerpt: string }[]>([]);
  const [quick, setQuick] = useState<Product | null>(null);
  useEffect(() => { fetchBrands().then(setBrands).catch(() => {}); fetchPosts().then((p) => setPosts(p.slice(0, 5))).catch(() => {}); }, []);
  const best = (products ?? []).slice().sort((a, b) => b.sold_count - a.sold_count).slice(0, 8);
  return (
    <>
      <Seo title="خرید آنلاین لاستیک سواری و سنگین" desc="خرید آنلاین انواع لاستیک خودروهای سبک و سنگین با ضمانت اصالت کالا، تنوع برند و ارسال سریع." />
      <section className="tread relative isolate overflow-hidden bg-ink pb-32 pt-12 text-white md:pb-40 md:pt-20">
        <div className="absolute inset-y-0 start-0 -z-10 w-1/2 max-md:hidden"><img src="/img/car.jpg" alt="" className="h-full w-full object-cover opacity-40 [mask-image:linear-gradient(to_left,transparent,black_60%)]" fetchPriority="high" /></div>
        <div className="absolute inset-y-0 end-0 -z-10 w-1/2 max-md:hidden"><img src="/img/truck.jpg" alt="" className="h-full w-full object-cover opacity-40 [mask-image:linear-gradient(to_right,transparent,black_60%)]" /></div>
        <div className="absolute inset-0 -z-10 md:hidden"><img src="/img/truck.jpg" alt="" className="h-full w-full object-cover opacity-25" /></div>
        <div className="absolute -bottom-24 start-1/2 -z-10 h-72 w-[40rem] -translate-x-1/2 rounded-full bg-brand/30 blur-3xl" />
        <div className="container-x text-center">
          <span className="rise inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs backdrop-blur"><span className="h-2 w-2 rounded-full bg-brand" />فروشگاه تخصصی لاستیک سبک و سنگین</span>
          <h1 className="rise mt-6 text-4xl font-bold leading-[1.35] md:text-6xl" style={{ animationDelay: ".08s" }}>انتخاب مطمئن، <span className="text-brand">حرکت قدرتمند</span></h1>
          <p className="rise mx-auto mt-5 max-w-xl text-base text-zinc-300 md:text-lg" style={{ animationDelay: ".16s" }}>خرید آنلاین انواع لاستیک خودروهای سبک و سنگین</p>
          <div className="rise mt-9 flex flex-col justify-center gap-3 sm:flex-row" style={{ animationDelay: ".24s" }}>
            <Link to="/passenger-tires" className="rounded-xl bg-brand px-8 py-4 font-bold shadow-lg shadow-brand/30 transition hover:-translate-y-0.5 hover:bg-brand-dark">خرید لاستیک سواری</Link>
            <Link to="/truck-tires" className="rounded-xl border border-white/25 bg-white/5 px-8 py-4 font-bold backdrop-blur transition hover:-translate-y-0.5 hover:border-brand hover:bg-white/10">خرید لاستیک سنگین</Link>
          </div>
        </div>
      </section>
      <TireFinder products={products ?? []} />

      <section className="container-x mt-20 grid gap-5 md:grid-cols-2">
        {[["/passenger-tires", "لاستیک خودروهای سواری", "/img/tire-tread.jpg", "سدان، هاچ‌بک و SUV"], ["/truck-tires", "لاستیک خودروهای سنگین", "/img/tire-truck3.jpg", "کامیون، کشنده، تریلی و اتوبوس"]].map(([to, t, img, s]) => (
          <Link key={to} to={to} className="group relative isolate flex h-72 items-end overflow-hidden rounded-3xl bg-ink p-7 text-white md:h-80">
            <img src={img} alt={t} loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-70 transition duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
            <div><p className="text-sm text-zinc-300">{s}</p><h2 className="mt-1 text-2xl font-bold">{t}</h2>
              <span className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-bold transition group-hover:gap-4">مشاهده محصولات<ArrowLeft className="h-4 w-4" /></span></div>
          </Link>))}
      </section>

      <section className="container-x mt-20">
        <div className="mb-8 flex items-end justify-between"><h2 className="text-2xl font-bold md:text-3xl">برندهای محبوب لاستیک</h2><Link to="/brands" className="text-sm font-bold text-brand">همه برندها</Link></div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {brands.slice(0, 12).map((b) => (
            <Link key={b.id} to={`/passenger-tires?brand=${encodeURIComponent(b.name)}`} className="group grid h-24 place-items-center rounded-2xl border bg-white p-3 text-center transition hover:border-brand hover:shadow-lg">
              {b.logo_url ? <img src={b.logo_url} alt={b.name} className="max-h-12" /> : <span className="text-lg font-bold tracking-wide text-steel transition group-hover:text-brand" dir="ltr">{b.name}</span>}
              {b.is_iranian && <span className="text-[11px] text-zinc-500">برند ایرانی</span>}
            </Link>))}
        </div>
      </section>

      <section className="container-x mt-20">
        <h2 className="mb-8 text-2xl font-bold md:text-3xl">پرفروش‌ترین لاستیک‌ها</h2>
        <div className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
          {error ? <ErrorBox msg={error} /> : !products ? <Skeleton n={4} /> : best.map((p) => <ProductCard key={p.id} p={p} onQuick={setQuick} />)}
        </div>
      </section>

      <section className="mt-20 bg-mist py-16"><div className="container-x">
        <h2 className="mb-10 text-center text-2xl font-bold md:text-3xl">چرا بازرگانی لاستیک مهین‌پور؟</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[[BadgeCheck, "ضمانت اصالت کالا", "تمام لاستیک‌ها با کد DOT و مشخصات اصلی عرضه می‌شوند."], [Boxes, "تنوع سایز و برند", "از پراید تا تریلی؛ همه سایزها در یک فروشگاه."], [Tag, "قیمت رقابتی", "قیمت مستقیم از تأمین‌کننده، بدون واسطه."], [Truck, "ارسال سریع و مطمئن", "بسته‌بندی استاندارد و ارسال به سراسر کشور."]].map(([I, t, d], i) => { const Icon = I as typeof Zap; return (
            <div key={i} className="rounded-2xl bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg"><span className="grid h-12 w-12 place-items-center rounded-xl bg-brand-soft text-brand"><Icon className="h-6 w-6" /></span><h3 className="mt-4 font-bold">{t as string}</h3><p className="mt-2 text-sm leading-7 text-zinc-600">{d as string}</p></div>); })}
        </div></div></section>

      <section className="container-x mt-20">
        <div className="mb-8 flex items-end justify-between"><h2 className="text-2xl font-bold md:text-3xl">آموزش و راهنما</h2><Link to="/blog" className="text-sm font-bold text-brand">همه مقالات</Link></div>
        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-5">
          {posts.map((a) => <Link key={a.slug} to={`/blog/${a.slug}`} className="group rounded-2xl border p-5 transition hover:border-brand hover:shadow-lg"><h3 className="font-bold leading-8 group-hover:text-brand">{a.title}</h3><p className="mt-2 text-sm text-zinc-500">{a.excerpt}</p></Link>)}
        </div>
      </section>
      <QuickView p={quick} onClose={() => setQuick(null)} />
    </>
  );
}
