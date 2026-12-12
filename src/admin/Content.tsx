import { useState } from "react";
import Crud from "./Crud";

const TABS = ["بنرها", "برندها", "مقالات", "سوالات متداول"] as const;
export default function Content() {
  const [t, setT] = useState<(typeof TABS)[number]>("بنرها");
  return (<div className="space-y-4"><div className="flex gap-2">{TABS.map((x) => <button key={x} onClick={() => setT(x)} className={`rounded-xl px-4 py-2 text-sm font-bold ${t === x ? "bg-ink text-white" : "bg-white"}`}>{x}</button>)}</div>
    {t === "بنرها" && <Crud key="b" table="banners" title="بنرها" order="sort_order" fields={[{ key: "title", label: "عنوان" }, { key: "subtitle", label: "زیرعنوان" }, { key: "image_url", label: "آدرس تصویر", list: false }, { key: "link", label: "لینک" }, { key: "position", label: "جایگاه", def: "home" }, { key: "sort_order", label: "ترتیب", type: "number" }, { key: "is_active", label: "فعال", type: "bool" }]} />}
    {t === "برندها" && <Crud key="br" table="brands" title="برندها" order="sort_order" fields={[{ key: "name", label: "نام" }, { key: "slug", label: "نامک (انگلیسی)" }, { key: "country", label: "کشور" }, { key: "logo_url", label: "آدرس لوگو", list: false }, { key: "is_iranian", label: "برند ایرانی", type: "bool", def: false }, { key: "sort_order", label: "ترتیب", type: "number" }, { key: "is_active", label: "فعال", type: "bool" }]} />}
    {t === "مقالات" && <Crud key="p" table="blog_posts" title="مقالات" fields={[{ key: "title", label: "عنوان" }, { key: "slug", label: "نامک (انگلیسی)" }, { key: "excerpt", label: "خلاصه" }, { key: "content", label: "متن", type: "textarea", list: false }, { key: "cover_url", label: "تصویر شاخص", list: false }, { key: "is_published", label: "منتشر شده", type: "bool" }]} />}
    {t === "سوالات متداول" && <Crud key="f" table="faqs" title="سوالات متداول" order="sort_order" fields={[{ key: "question", label: "سوال" }, { key: "answer", label: "پاسخ", type: "textarea" }, { key: "sort_order", label: "ترتیب", type: "number" }, { key: "is_active", label: "فعال", type: "bool" }]} />}</div>);
}
