// All money in the app is integer TOMAN (same unit as the DB).
const fa = new Intl.NumberFormat("fa-IR");
export const num = (n: number | string) => fa.format(Number(n));
export const toman = (n: number) => `${fa.format(Math.round(n))} تومان`;
export const jdate = (d: string | Date, time = false) =>
  new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric", month: "long", day: "numeric", ...(time ? { hour: "2-digit", minute: "2-digit" } : {}) }).format(new Date(d));
export const faDigitsToEn = (s: string) => s.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
export const dotToText = (d: string | null) => {
  if (!d || d.length !== 4) return "—";
  return `هفته ${num(d.slice(0, 2))} سال ${num("20" + d.slice(2))} میلادی`;
};
