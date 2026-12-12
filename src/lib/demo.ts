// READ-ONLY catalogue preview used ONLY when VITE_SUPABASE_URL is not configured (local preview).
// Checkout, accounts and admin are disabled in this mode. Production reads everything from Supabase.
import type { Brand, Product, ShippingMethod } from "./types";
const B = (name: string, slug: string, country: string, ir = false): Brand => ({ id: slug, name, slug, country, is_iranian: ir });
export const demoBrands: Brand[] = [B("Michelin","michelin","فرانسه"),B("Bridgestone","bridgestone","ژاپن"),B("Continental","continental","آلمان"),B("Pirelli","pirelli","ایتالیا"),B("Goodyear","goodyear","آمریکا"),B("Hankook","hankook","کره جنوبی"),B("Kumho","kumho","کره جنوبی"),B("Yokohama","yokohama","ژاپن"),B("بارز","barez","ایران",true),B("یزد تایر","yazd-tire","ایران",true),B("ایران یاسا","iran-yasa","ایران",true)];
const bm = Object.fromEntries(demoBrands.map((b) => [b.slug, b]));
type R = [string, string, string, "passenger" | "truck", string, number, number | null, number, number, string, string, string, string, string, string | null, string | null, number, number | null];
// slug,title,brand,kind,model,price,sale,rating,sold,size,load,speed,country,dot,vehicle,position,stock,rim
const rows: R[] = [
["michelin-primacy4-205-55r16","لاستیک میشلن 205/55R16 Primacy 4","michelin","passenger","Primacy 4",9800000,8900000,4.8,320,"205/55R16","91","V","فرانسه","4224","سدان",null,34,16],
["bridgestone-turanza-215-60r16","لاستیک بریجستون 215/60R16 Turanza T005","bridgestone","passenger","Turanza T005",10400000,null,4.7,210,"215/60R16","95","H","ژاپن","3924","سدان / SUV",null,22,16],
["continental-comfort-195-65r15","لاستیک کنتیننتال 195/65R15 ComfortContact","continental","passenger","ComfortContact CC6",7600000,6900000,4.6,415,"195/65R15","91","H","آلمان","4124","سدان",null,48,15],
["pirelli-p7-225-45r17","لاستیک پیرلی 225/45R17 Cinturato P7","pirelli","passenger","Cinturato P7",12500000,null,4.7,98,"225/45R17","94","W","ایتالیا","4324","اسپرت",null,3,17],
["hankook-ventus-205-55r16","لاستیک هانکوک 205/55R16 Ventus Prime3","hankook","passenger","Ventus Prime3",6900000,6200000,4.5,540,"205/55R16","91","V","کره جنوبی","4224","سدان",null,57,16],
["kumho-solus-185-65r15","لاستیک کومهو 185/65R15 Solus","kumho","passenger","Solus KH17",4800000,null,4.3,610,"185/65R15","88","T","کره جنوبی","3924","هاچ‌بک",null,40,15],
["barez-205-60r14","لاستیک بارز 205/60R14 P624","barez","passenger","P624",3100000,2850000,4.2,980,"205/60R14","88","H","ایران","4324","سدان",null,80,14],
["yazd-185-65r14","لاستیک یزد تایر 185/65R14","yazd-tire","passenger","Y-100",2650000,null,4.1,720,"185/65R14","86","T","ایران","4224","هاچ‌بک",null,0,14],
["michelin-xze2-315-80r225","لاستیک میشلن 315/80R22.5 X Multi Z","michelin","truck","X Multi Z",42500000,39800000,4.9,75,"315/80R22.5","156/150","L","فرانسه","4124","کشنده","محور جلو",14,22.5],
["bridgestone-r249-295-80r225","لاستیک بریجستون 295/80R22.5 R249","bridgestone","truck","R249 Ecopia",38700000,null,4.7,64,"295/80R22.5","152/148","M","ژاپن","3924","کامیون","محور جلو",9,22.5],
["continental-hdr2-385-65r225","لاستیک کنتیننتال 385/65R22.5 HTR2","continental","truck","HTR2",41200000,null,4.6,41,"385/65R22.5","160","K","آلمان","4324","تریلی","محور تریلر",12,22.5],
["goodyear-kmax-315-70r225","لاستیک گودیر 315/70R22.5 KMAX S","goodyear","truck","KMAX S",40100000,37900000,4.7,52,"315/70R22.5","154/150","L","آمریکا","4224","کشنده","محور عقب",6,22.5],
["hankook-ah35-295-80r225","لاستیک هانکوک 295/80R22.5 AH35","hankook","truck","AH35",33800000,31500000,4.5,88,"295/80R22.5","152/148","M","کره جنوبی","4124","اتوبوس","محور جلو",25,22.5],
["yokohama-104z-11r225","لاستیک یوکوهاما 11R22.5 104ZR","yokohama","truck","104ZR",31900000,null,4.4,37,"11R22.5","146/143","L","ژاپن","3924","کامیون","محور عقب",18,22.5],
["barez-1200r20","لاستیک بارز 12.00R20 کامیون","barez","truck","BZ-700",24500000,22900000,4.3,260,"12.00R20","152/149","J","ایران","4324","کامیون","محور عقب",44,20],
["iran-yasa-1100r20","لاستیک ایران یاسا 11.00R20","iran-yasa","truck","IY-300",21800000,null,4.2,190,"11.00R20","146/143","J","ایران","4224","کامیون","محور عقب",30,20],
];
export const demoProducts: Product[] = rows.map((r, i) => {
  const m = r[9].match(/^(\d+)\/(\d+)R/);
  return {
    id: r[0], slug: r[0], title: r[1], kind: r[3], model: r[4], description: "توضیحات کامل محصول از پنل مدیریت ثبت می‌شود.",
    price: r[5], sale_price: r[6], rating: r[7], sold_count: r[8], created_at: new Date(Date.now() - i * 864e5 * 3).toISOString(), is_active: true,
    brand: bm[r[2]], stock: r[16], low_threshold: 8,
    spec: { width: m ? +m[1] : null, aspect_ratio: m ? +m[2] : null, rim_diameter: r[17], size_label: r[9], load_index: r[10], speed_rating: r[11], country: r[12], dot_date: r[13], season: r[3] === "passenger" ? "تابستانی" : null, vehicle_type: r[14], position: r[15], usage_type: r[3] === "truck" ? "بین‌شهری" : null },
    images: r[3] === "passenger" ? ["/img/tire-tread.jpg"] : ["/img/tire-truck.jpg", "/img/tire-truck2.jpg"],
  };
});
export const demoShipping: ShippingMethod[] = [
  { id: "d1", name: "پست پیشتاز", cost: 150000, free_over: 15000000, eta_text: "۳ تا ۵ روز کاری" },
  { id: "d2", name: "تیپاکس", cost: 220000, free_over: 20000000, eta_text: "۲ تا ۴ روز کاری" },
  { id: "d3", name: "حمل با باربری (سنگین)", cost: 600000, free_over: 40000000, eta_text: "۳ تا ۷ روز کاری" },
];
export const demoPosts = [
  { slug: "tire-size-guide", title: "راهنمای انتخاب سایز لاستیک", excerpt: "عدد 205/55R16 یعنی چه؟", content: "در سایز 205/55R16، عدد ۲۰۵ عرض آج به میلی‌متر، ۵۵ نسبت ارتفاع دیواره به عرض (٪) و ۱۶ قطر رینگ به اینچ است." },
  { slug: "light-vs-heavy", title: "تفاوت لاستیک خودروهای سبک و سنگین", excerpt: "ساختار، فشار باد و ظرفیت بار", content: "لاستیک سنگین با ساختار تمام‌فولادی، فشار باد بالاتر و شاخص بار دوگانه ساخته می‌شود." },
  { slug: "when-to-replace", title: "زمان مناسب تعویض لاستیک", excerpt: "عمق آج و عمر مفید", content: "وقتی عمق آج به ۱.۶ میلی‌متر برسد یا لاستیک بیش از ۶ سال عمر داشته باشد، باید تعویض شود." },
  { slug: "dot-date", title: "بررسی تاریخ تولید لاستیک", excerpt: "کد DOT را بخوانید", content: "چهار رقم آخر کد DOT هفته و سال تولید را نشان می‌دهد؛ مثلاً 4224 یعنی هفته ۴۲ سال ۲۰۲۴." },
  { slug: "choose-brand", title: "راهنمای انتخاب برند لاستیک", excerpt: "برند، بودجه و نوع استفاده", content: "برندهای پریمیوم عمر و ایمنی بیشتر، برندهای متوسط بهترین نسبت قیمت به کیفیت و برندهای ایرانی گزینه اقتصادی‌اند." },
];
export const demoFaqs = [
  { question: "چگونه سایز لاستیک خودرو را پیدا کنم؟", answer: "سایز روی دیواره لاستیک فعلی (مثل 205/55R16) و برچسب درب راننده درج شده است." },
  { question: "تاریخ تولید لاستیک را چطور بررسی کنم؟", answer: "چهار رقم DOT روی دیواره: دو رقم اول هفته و دو رقم دوم سال تولید است؛ مثلاً 4224 یعنی هفته ۴۲ سال ۲۰۲۴." },
  { question: "ارسال سفارش چقدر طول می‌کشد؟", answer: "بسته به روش ارسال و مقصد، بین ۲ تا ۷ روز کاری." },
  { question: "آیا امکان مرجوعی وجود دارد؟", answer: "شرایط ارسال و بازگشت کالا در صفحه مربوطه توضیح داده شده است." },
];
