import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/context/AppContext";
import { invalidateCatalog, mapProduct } from "@/lib/api";
import type { Brand, Product } from "@/lib/types";
import { num, toman } from "@/lib/format";

const SEL = "*, brand:brands(*), spec:tire_specifications(*), images:product_images(url,sort_order), inv:inventory(quantity,low_stock_threshold)";
const I = ({ label, ...p }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) => <label className="block text-xs font-bold">{label}<input {...p} className="mt-1 h-10 w-full rounded-xl border px-3 text-sm font-normal" /></label>;
type Form = { id?: string; title: string; slug: string; brand_id: string; kind: "passenger" | "truck"; model: string; description: string; price: number; sale_price: number | ""; is_active: boolean; size_label: string; width: number | ""; aspect_ratio: number | ""; rim_diameter: number | ""; load_index: string; speed_rating: string; country: string; dot_date: string; season: string; vehicle_type: string; position: string; usage_type: string; stock: number; images: string[] };
const empty: Form = { title: "", slug: "", brand_id: "", kind: "passenger", model: "", description: "", price: 0, sale_price: "", is_active: true, size_label: "", width: "", aspect_ratio: "", rim_diameter: "", load_index: "", speed_rating: "", country: "", dot_date: "", season: "", vehicle_type: "", position: "", usage_type: "", stock: 0, images: [] };
const n = (v: number | "") => (v === "" ? null : Number(v));

export default function Products() {
  const { toast } = useApp(); const [list, setList] = useState<Product[]>([]); const [brands, setBrands] = useState<Brand[]>([]); const [f, setF] = useState<Form | null>(null); const [q, setQ] = useState(""); const [busy, setBusy] = useState(false);
  const load = async () => { const { data, error } = await supabase.from("products").select(SEL).order("created_at", { ascending: false }); if (error) toast(error.message); setList((data ?? []).map(mapProduct)); invalidateCatalog(); };
  useEffect(() => { load(); supabase.from("brands").select("*").order("name").then(({ data }) => setBrands((data ?? []) as Brand[])); }, []); // eslint-disable-line
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((s) => ({ ...s!, [k]: v }));
  const open = (p?: Product) => setF(p ? { id: p.id, title: p.title, slug: p.slug, brand_id: p.brand.id, kind: p.kind, model: p.model ?? "", description: p.description ?? "", price: p.price, sale_price: p.sale_price ?? "", is_active: p.is_active, size_label: p.spec.size_label, width: p.spec.width ?? "", aspect_ratio: p.spec.aspect_ratio ?? "", rim_diameter: p.spec.rim_diameter ?? "", load_index: p.spec.load_index ?? "", speed_rating: p.spec.speed_rating ?? "", country: p.spec.country ?? "", dot_date: p.spec.dot_date ?? "", season: p.spec.season ?? "", vehicle_type: p.spec.vehicle_type ?? "", position: p.spec.position ?? "", usage_type: p.spec.usage_type ?? "", stock: p.stock, images: p.images } : { ...empty, brand_id: brands[0]?.id ?? "" });
  const upload = async (files: FileList | null) => {
    if (!files) return; const urls: string[] = [];
    for (const file of Array.from(files)) { const path = `${crypto.randomUUID()}.${file.name.split(".").pop()}`; const { error } = await supabase.storage.from("product-images").upload(path, file); if (error) { toast(error.message); continue; } urls.push(supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl); }
    setF((s) => ({ ...s!, images: [...s!.images, ...urls] }));
  };
  const save = async () => {
    const x = f!; if (!x.title || !x.brand_id || !x.size_label || x.price <= 0) return toast("عنوان، برند، سایز و قیمت الزامی است");
    if (x.sale_price !== "" && Number(x.sale_price) > x.price) return toast("قیمت تخفیفی نباید از قیمت اصلی بیشتر باشد");
    setBusy(true);
    const slug = x.slug || `${x.title}-${Date.now()}`.replace(/\s+/g, "-").replace(/[^\p{L}\p{N}-]/gu, "");
    const prod = { title: x.title, slug, brand_id: x.brand_id, kind: x.kind, model: x.model, description: x.description, price: x.price, sale_price: n(x.sale_price), is_active: x.is_active };
    const r = x.id ? await supabase.from("products").update(prod).eq("id", x.id).select("id").single() : await supabase.from("products").insert(prod).select("id").single();
    if (r.error) { setBusy(false); return toast(r.error.message); }
    const id = r.data.id;
    const spec = { product_id: id, size_label: x.size_label, width: n(x.width), aspect_ratio: n(x.aspect_ratio), rim_diameter: n(x.rim_diameter), load_index: x.load_index, speed_rating: x.speed_rating, country: x.country, dot_date: x.dot_date, season: x.season, vehicle_type: x.vehicle_type, position: x.position, usage_type: x.usage_type };
    const e1 = (await supabase.from("tire_specifications").upsert(spec)).error;
    if (!x.id) { await supabase.from("inventory").upsert({ product_id: id, quantity: 0 }); if (x.stock > 0) await supabase.rpc("admin_adjust_stock", { p_product: id, p_delta: x.stock, p_reason: "initial" }); }
    await supabase.from("product_images").delete().eq("product_id", id);
    if (x.images.length) await supabase.from("product_images").insert(x.images.map((url, i) => ({ product_id: id, url, sort_order: i })));
    setBusy(false); if (e1) return toast(e1.message); toast("محصول ذخیره شد"); setF(null); load();
  };
  const del = async (p: Product) => { if (!confirm(`«${p.title}» حذف شود؟ (اگر سفارش دارد به‌جای حذف، غیرفعالش کنید)`)) return; const { error } = await supabase.from("products").delete().eq("id", p.id); toast(error ? "حذف نشد؛ محصول در سفارش‌ها استفاده شده است. آن را غیرفعال کنید." : "حذف شد"); load(); };
  const exportXlsx = async () => {
    const ExcelJS = (await import("exceljs")).default; const wb = new ExcelJS.Workbook(); const ws = wb.addWorksheet("products");
    ws.columns = ["slug", "title", "brand_slug", "kind", "model", "price", "sale_price", "stock", "size_label", "width", "aspect_ratio", "rim_diameter", "load_index", "speed_rating", "country", "dot_date", "season", "vehicle_type", "position", "usage_type", "is_active"].map((k) => ({ header: k, key: k, width: 18 }));
    list.forEach((p) => ws.addRow({ slug: p.slug, title: p.title, brand_slug: p.brand.slug, kind: p.kind, model: p.model, price: p.price, sale_price: p.sale_price, stock: p.stock, ...p.spec, is_active: p.is_active ? 1 : 0 }));
    const buf = await wb.xlsx.writeBuffer(); const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([buf])); a.download = "products.xlsx"; a.click();
  };
  const importXlsx = async (file?: File) => {
    if (!file) return; const ExcelJS = (await import("exceljs")).default; const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await file.arrayBuffer()); const ws = wb.worksheets[0];
    const head = (ws.getRow(1).values as unknown[]).slice(1).map(String); let ok = 0; const errors: string[] = [];
    for (let r = 2; r <= ws.rowCount; r++) {
      const v = (ws.getRow(r).values as unknown[]).slice(1); const o: Record<string, unknown> = {}; head.forEach((h, i) => (o[h] = v[i] ?? null)); if (!o.slug || !o.title) continue;
      const b = brands.find((x) => x.slug === o.brand_slug); if (!b) { errors.push(`ردیف ${r}: برند نامعتبر`); continue; }
      if (!["passenger", "truck"].includes(String(o.kind)) || !(Number(o.price) > 0) || !o.size_label) { errors.push(`ردیف ${r}: داده نامعتبر`); continue; }
      const { data, error } = await supabase.from("products").upsert({ slug: String(o.slug), title: String(o.title), brand_id: b.id, kind: o.kind, model: o.model, price: Number(o.price), sale_price: o.sale_price ? Number(o.sale_price) : null, is_active: Number(o.is_active ?? 1) === 1 }, { onConflict: "slug" }).select("id").single();
      if (error) { errors.push(`ردیف ${r}: ${error.message}`); continue; }
      await supabase.from("tire_specifications").upsert({ product_id: data.id, size_label: String(o.size_label), width: o.width, aspect_ratio: o.aspect_ratio, rim_diameter: o.rim_diameter, load_index: o.load_index, speed_rating: o.speed_rating, country: o.country, dot_date: o.dot_date ? String(o.dot_date) : null, season: o.season, vehicle_type: o.vehicle_type, position: o.position, usage_type: o.usage_type });
      const { data: inv } = await supabase.from("inventory").select("quantity").eq("product_id", data.id).maybeSingle(); const target = Number(o.stock ?? 0);
      if (!inv) await supabase.from("inventory").insert({ product_id: data.id, quantity: 0 }); const delta = target - (inv?.quantity ?? 0);
      if (delta !== 0) await supabase.rpc("admin_adjust_stock", { p_product: data.id, p_delta: delta, p_reason: "excel import" }); ok++;
    }
    toast(`${num(ok)} محصول وارد شد${errors.length ? ` — ${num(errors.length)} خطا` : ""}`); if (errors.length) alert(errors.join("\n")); load();
  };
  const shown = list.filter((p) => (p.title + p.spec.size_label).includes(q));
  return (<div><div className="mb-4 flex flex-wrap items-center gap-2"><h1 className="me-auto text-xl font-bold">محصولات ({num(list.length)})</h1>
    <input placeholder="جستجو…" aria-label="جستجو" value={q} onChange={(e) => setQ(e.target.value)} className="h-10 rounded-xl border px-3 text-sm" />
    <button onClick={exportXlsx} className="rounded-xl border bg-white px-3 py-2 text-sm font-bold">خروجی اکسل</button>
    <label className="cursor-pointer rounded-xl border bg-white px-3 py-2 text-sm font-bold">ورود از اکسل<input type="file" accept=".xlsx" hidden onChange={(e) => importXlsx(e.target.files?.[0])} /></label>
    <button onClick={() => open()} className="rounded-xl bg-brand px-4 py-2 text-sm font-bold text-white">محصول جدید</button></div>
    <div className="overflow-x-auto rounded-2xl bg-white"><table className="w-full text-sm"><thead className="bg-zinc-50 text-zinc-500"><tr>{["", "محصول", "سایز", "قیمت", "موجودی", "وضعیت", ""].map((h, i) => <th key={i} className="p-3 text-start font-normal">{h}</th>)}</tr></thead><tbody>
      {shown.map((p) => <tr key={p.id} className="border-t"><td className="p-2"><img src={p.images[0]} alt="" className="h-10 w-14 rounded object-cover" /></td><td className="max-w-xs truncate p-3">{p.title}</td><td className="p-3" dir="ltr">{p.spec.size_label}</td><td className="p-3">{toman(p.sale_price ?? p.price)}</td><td className={`p-3 font-bold ${p.stock <= p.low_threshold ? "text-red-600" : ""}`}>{num(p.stock)}</td><td className="p-3">{p.is_active ? "فعال" : "غیرفعال"}</td><td className="space-x-3 space-x-reverse p-3 text-end"><button className="font-bold text-brand" onClick={() => open(p)}>ویرایش</button><button className="text-red-600" onClick={() => del(p)}>حذف</button></td></tr>)}</tbody></table></div>
    {f && <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-4"><div className="mx-auto max-w-3xl space-y-4 rounded-2xl bg-white p-6"><h2 className="text-lg font-bold">{f.id ? "ویرایش محصول" : "محصول جدید"}</h2>
      <div className="grid gap-3 md:grid-cols-2"><I label="عنوان" value={f.title} onChange={(e) => set("title", e.target.value)} /><I label="نامک (slug، انگلیسی)" dir="ltr" value={f.slug} onChange={(e) => set("slug", e.target.value)} />
        <label className="block text-xs font-bold">برند<select value={f.brand_id} onChange={(e) => set("brand_id", e.target.value)} className="mt-1 h-10 w-full rounded-xl border bg-white px-2 text-sm font-normal">{brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
        <label className="block text-xs font-bold">دسته<select value={f.kind} onChange={(e) => set("kind", e.target.value as Form["kind"])} className="mt-1 h-10 w-full rounded-xl border bg-white px-2 text-sm font-normal"><option value="passenger">لاستیک سواری</option><option value="truck">لاستیک سنگین</option></select></label>
        <I label="مدل" value={f.model} onChange={(e) => set("model", e.target.value)} /><I label="سایز کامل (مثلاً 205/55R16)" dir="ltr" value={f.size_label} onChange={(e) => set("size_label", e.target.value)} />
        <I label="قیمت (تومان)" type="number" value={f.price} onChange={(e) => set("price", Number(e.target.value))} /><I label="قیمت با تخفیف (تومان)" type="number" value={f.sale_price} onChange={(e) => set("sale_price", e.target.value === "" ? "" : Number(e.target.value))} />
        <I label="عرض" type="number" value={f.width} onChange={(e) => set("width", e.target.value === "" ? "" : Number(e.target.value))} /><I label="پروفیل (فاق)" type="number" value={f.aspect_ratio} onChange={(e) => set("aspect_ratio", e.target.value === "" ? "" : Number(e.target.value))} />
        <I label="قطر رینگ" type="number" step="0.5" value={f.rim_diameter} onChange={(e) => set("rim_diameter", e.target.value === "" ? "" : Number(e.target.value))} /><I label="شاخص بار" dir="ltr" value={f.load_index} onChange={(e) => set("load_index", e.target.value)} />
        <I label="رده سرعت" dir="ltr" value={f.speed_rating} onChange={(e) => set("speed_rating", e.target.value)} /><I label="کشور سازنده" value={f.country} onChange={(e) => set("country", e.target.value)} />
        <I label="تاریخ تولید DOT (چهار رقم، مثلاً 4224)" dir="ltr" maxLength={4} value={f.dot_date} onChange={(e) => set("dot_date", e.target.value)} /><I label="فصل / نوع" value={f.season} onChange={(e) => set("season", e.target.value)} />
        <I label="نوع خودرو" value={f.vehicle_type} onChange={(e) => set("vehicle_type", e.target.value)} /><I label="موقعیت نصب (سنگین)" value={f.position} onChange={(e) => set("position", e.target.value)} /><I label="نوع کاربری (سنگین)" value={f.usage_type} onChange={(e) => set("usage_type", e.target.value)} />
        {!f.id && <I label="موجودی اولیه" type="number" value={f.stock} onChange={(e) => set("stock", Number(e.target.value))} />}</div>
      <label className="block text-xs font-bold">توضیحات<textarea rows={3} value={f.description} onChange={(e) => set("description", e.target.value)} className="mt-1 w-full rounded-xl border p-2 text-sm font-normal" /></label>
      <div><div className="mb-2 flex flex-wrap gap-2">{f.images.map((u, i) => <div key={u} className="relative"><img src={u} alt="" className="h-16 w-20 rounded-lg object-cover" /><button aria-label="حذف تصویر" onClick={() => set("images", f.images.filter((_, j) => j !== i))} className="absolute -end-1 -top-1 h-5 w-5 rounded-full bg-red-600 text-xs text-white">×</button></div>)}</div><input type="file" accept="image/*" multiple onChange={(e) => upload(e.target.files)} aria-label="آپلود تصویر" /></div>
      <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" className="accent-[#FF6B00]" checked={f.is_active} onChange={(e) => set("is_active", e.target.checked)} />فعال (نمایش در فروشگاه)</label>
      <div className="flex gap-2"><button disabled={busy} onClick={save} className="flex-1 rounded-xl bg-brand py-3 font-bold text-white">ذخیره</button><button onClick={() => setF(null)} className="rounded-xl border px-6">انصراف</button></div></div></div>}</div>);
}
