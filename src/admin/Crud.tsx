import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useApp } from "@/context/AppContext";

export interface Field { key: string; label: string; type?: "text" | "number" | "bool" | "textarea" | "date" | "select"; options?: [string, string][]; list?: boolean; required?: boolean; def?: unknown }
type Row = Record<string, unknown>;
export default function Crud({ table, title, fields, order = "created_at", transform }: { table: string; title: string; fields: Field[]; order?: string; transform?: (r: Row) => Row }) {
  const { toast } = useApp(); const [rows, setRows] = useState<Row[]>([]); const [edit, setEdit] = useState<Row | null>(null); const [busy, setBusy] = useState(false);
  const load = () => supabase.from(table).select("*").order(order, { ascending: false }).then(({ data, error }) => { if (error) toast(error.message); setRows(data ?? []); });
  useEffect(() => { load(); }, [table]); // eslint-disable-line
  const blank = () => Object.fromEntries(fields.map((f) => [f.key, f.def ?? (f.type === "bool" ? true : f.type === "number" ? 0 : "")]));
  const save = async () => {
    setBusy(true); let r: Row = { ...edit! };
    fields.forEach((f) => { if (f.type === "number") r[f.key] = r[f.key] === "" || r[f.key] === null ? null : Number(r[f.key]); if (f.type === "date" && !r[f.key]) r[f.key] = null; });
    if (transform) r = transform(r);
    const { error } = r.id ? await supabase.from(table).update(r).eq("id", r.id as string) : await supabase.from(table).insert(r);
    setBusy(false); if (error) return toast(error.message); toast("ذخیره شد"); setEdit(null); load();
  };
  const del = async (id: string) => { if (!confirm("حذف شود؟")) return; const { error } = await supabase.from(table).delete().eq("id", id); if (error) toast(error.message); else load(); };
  return (
    <div><div className="mb-4 flex items-center justify-between"><h1 className="text-xl font-bold">{title}</h1><button onClick={() => setEdit(blank())} className="rounded-xl bg-brand px-4 py-2 text-sm font-bold text-white">افزودن</button></div>
      <div className="overflow-x-auto rounded-2xl bg-white"><table className="w-full text-sm"><thead className="bg-zinc-50 text-zinc-500"><tr>{fields.filter((f) => f.list !== false).map((f) => <th key={f.key} className="p-3 text-start font-normal">{f.label}</th>)}<th /></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.id as string} className="border-t">{fields.filter((f) => f.list !== false).map((f) => <td key={f.key} className="max-w-[16rem] truncate p-3">{f.type === "bool" ? (r[f.key] ? "✓" : "—") : String(r[f.key] ?? "—")}</td>)}<td className="space-x-3 space-x-reverse p-3 text-end"><button className="font-bold text-brand" onClick={() => setEdit({ ...r })}>ویرایش</button><button className="text-red-600" onClick={() => del(r.id as string)}>حذف</button></td></tr>)}
          {rows.length === 0 && <tr><td className="p-8 text-center text-zinc-400" colSpan={9}>موردی ثبت نشده است</td></tr>}</tbody></table></div>
      {edit && <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4"><div className="max-h-[90vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-2xl bg-white p-6"><h2 className="font-bold">{edit.id ? "ویرایش" : "افزودن"} {title}</h2>
        {fields.map((f) => <label key={f.key} className="block text-sm font-bold">{f.label}
          {f.type === "bool" ? <input type="checkbox" className="ms-3 h-4 w-4 accent-[#FF6B00]" checked={!!edit[f.key]} onChange={(e) => setEdit({ ...edit, [f.key]: e.target.checked })} />
            : f.type === "textarea" ? <textarea rows={4} value={String(edit[f.key] ?? "")} onChange={(e) => setEdit({ ...edit, [f.key]: e.target.value })} className="mt-1 w-full rounded-xl border p-2 font-normal" />
            : f.type === "select" ? <select value={String(edit[f.key] ?? "")} onChange={(e) => setEdit({ ...edit, [f.key]: e.target.value })} className="mt-1 h-10 w-full rounded-xl border bg-white px-2 font-normal">{f.options!.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
            : <input type={f.type === "number" ? "number" : f.type === "date" ? "datetime-local" : "text"} value={f.type === "date" && edit[f.key] ? String(edit[f.key]).slice(0, 16) : String(edit[f.key] ?? "")} onChange={(e) => setEdit({ ...edit, [f.key]: e.target.value })} dir={f.type === "number" ? "ltr" : undefined} className="mt-1 h-10 w-full rounded-xl border px-3 font-normal" />}</label>)}
        <div className="flex gap-2 pt-2"><button disabled={busy} onClick={save} className="flex-1 rounded-xl bg-brand py-2.5 font-bold text-white">ذخیره</button><button onClick={() => setEdit(null)} className="rounded-xl border px-5">انصراف</button></div></div></div>}
    </div>);
}
