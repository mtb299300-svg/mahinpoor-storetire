import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { supabase, isLive } from "@/lib/supabase";
import { faDigitsToEn } from "@/lib/format";
import Seo from "@/components/shop/Seo";

const In = (p: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) => { const { label, ...r } = p; return <label className="block text-sm font-bold">{label}<input {...r} className="mt-1.5 h-12 w-full rounded-xl border px-3 font-normal outline-none focus:border-brand" /></label>; };
const msg = (m: string) => /Invalid login/i.test(m) ? "ایمیل یا گذرواژه نادرست است" : /already registered/i.test(m) ? "این ایمیل قبلاً ثبت شده است" : /at least|weak/i.test(m) ? "گذرواژه باید حداقل ۸ نویسه باشد" : /not confirmed/i.test(m) ? "ایمیل خود را تأیید کنید" : "خطایی رخ داد؛ دوباره تلاش کنید";

export default function Auth({ mode }: { mode: "login" | "register" | "forgot" | "reset" }) {
  const nav = useNavigate(); const [sp] = useSearchParams(); const next = sp.get("next") ?? "/account";
  const [v, setV] = useState({ email: "", password: "", name: "", mobile: "" }); const [err, setErr] = useState(""); const [ok, setOk] = useState(""); const [busy, setBusy] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setV((s) => ({ ...s, [k]: k === "mobile" ? faDigitsToEn(e.target.value) : e.target.value }));
  const titles = { login: "ورود به حساب", register: "ثبت‌نام", forgot: "بازیابی گذرواژه", reset: "تعیین گذرواژه جدید" };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(""); setOk(""); if (!isLive) return setErr("اتصال Supabase تنظیم نشده است.");
    if (mode === "register" && !/^09\d{9}$/.test(v.mobile)) return setErr("شماره موبایل معتبر نیست");
    if ((mode === "register" || mode === "reset") && v.password.length < 8) return setErr("گذرواژه باید حداقل ۸ نویسه باشد");
    setBusy(true);
    try {
      if (mode === "login") { const { error } = await supabase.auth.signInWithPassword({ email: v.email, password: v.password }); if (error) throw error; nav(next); }
      if (mode === "register") { const { data, error } = await supabase.auth.signUp({ email: v.email, password: v.password, options: { data: { full_name: v.name, mobile: v.mobile } } }); if (error) throw error; if (data.session) nav(next); else setOk("ثبت‌نام انجام شد. لینک تأیید به ایمیل شما ارسال شد."); }
      if (mode === "forgot") { const { error } = await supabase.auth.resetPasswordForEmail(v.email, { redirectTo: `${location.origin}/reset-password` }); if (error) throw error; setOk("اگر این ایمیل ثبت شده باشد، لینک بازیابی ارسال شد."); }
      if (mode === "reset") { const { error } = await supabase.auth.updateUser({ password: v.password }); if (error) throw error; setOk("گذرواژه تغییر کرد."); setTimeout(() => nav("/account"), 1200); }
    } catch (x) { setErr(msg((x as Error).message)); } finally { setBusy(false); }
  };
  return (
    <div className="container-x grid min-h-[60vh] place-items-center py-12"><Seo title={titles[mode]} />
      <form onSubmit={submit} className="w-full max-w-md space-y-4 rounded-3xl border p-7 shadow-xl"><h1 className="text-2xl font-bold">{titles[mode]}</h1>
        {mode === "register" && <><In label="نام و نام خانوادگی" value={v.name} onChange={set("name")} required /><In label="شماره موبایل" value={v.mobile} onChange={set("mobile")} dir="ltr" inputMode="numeric" maxLength={11} required /></>}
        {mode !== "reset" && <In label="ایمیل" type="email" value={v.email} onChange={set("email")} dir="ltr" required autoComplete="email" />}
        {mode !== "forgot" && <In label={mode === "reset" ? "گذرواژه جدید" : "گذرواژه"} type="password" value={v.password} onChange={set("password")} dir="ltr" required autoComplete={mode === "login" ? "current-password" : "new-password"} />}
        {err && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{err}</p>}{ok && <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{ok}</p>}
        <button disabled={busy} className="h-12 w-full rounded-xl bg-brand font-bold text-white hover:bg-brand-dark disabled:opacity-60">{busy ? "لطفاً صبر کنید…" : titles[mode]}</button>
        <div className="flex justify-between text-sm">{mode === "login" ? <><Link to="/register" className="text-brand">ساخت حساب جدید</Link><Link to="/forgot-password" className="text-zinc-500">فراموشی گذرواژه</Link></> : <Link to="/login" className="text-brand">ورود به حساب</Link>}</div></form></div>);
}
