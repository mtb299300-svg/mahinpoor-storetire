import { supabase, isLive } from "./supabase";
import { demoBrands, demoProducts, demoShipping, demoPosts, demoFaqs } from "./demo";
import type { Brand, Product, ShippingMethod } from "./types";

const SEL = "*, brand:brands(*), spec:tire_specifications(*), images:product_images(url,sort_order), inv:inventory(quantity,low_stock_threshold)";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const mapProduct = (r: any): Product => {
  const one = (x: any) => (Array.isArray(x) ? x[0] : x);
  const inv = one(r.inv);
  return { ...r, brand: one(r.brand), spec: one(r.spec),
    images: [...(r.images ?? [])].sort((a: any, b: any) => a.sort_order - b.sort_order).map((i: any) => i.url),
    stock: inv?.quantity ?? 0, low_threshold: inv?.low_stock_threshold ?? 8 };
};
let cache: Promise<Product[]> | null = null;
export const invalidateCatalog = () => { cache = null; };
export function fetchProducts(): Promise<Product[]> {
  if (!isLive) return Promise.resolve(demoProducts);
  cache ??= (async () => {
    const { data, error } = await supabase.from("products").select(SEL).eq("is_active", true).order("created_at", { ascending: false }).limit(2000);
    if (error) { cache = null; throw error; }
    return (data ?? []).map(mapProduct);
  })();
  return cache;
}
export async function fetchBrands(): Promise<Brand[]> {
  if (!isLive) return demoBrands;
  const { data, error } = await supabase.from("brands").select("*").eq("is_active", true).order("sort_order");
  if (error) throw error; return data as Brand[];
}
export async function fetchShipping(): Promise<ShippingMethod[]> {
  if (!isLive) return demoShipping;
  const { data, error } = await supabase.from("shipping_methods").select("*").eq("is_active", true).order("sort_order");
  if (error) throw error; return data as ShippingMethod[];
}
export async function fetchPosts() {
  if (!isLive) return demoPosts;
  const { data, error } = await supabase.from("blog_posts").select("slug,title,excerpt,content").eq("is_published", true).order("created_at", { ascending: false });
  if (error) throw error; return data as typeof demoPosts;
}
export async function fetchFaqs(): Promise<{ question: string; answer: string }[]> {
  if (!isLive) return demoFaqs;
  const { data } = await supabase.from("faqs").select("question,answer").eq("is_active", true).order("sort_order");
  return data ?? [];
}
export async function fetchStore() {
  const d = { name: "بازرگانی لاستیک مهین‌پور", phone: "021-91000000", email: "info@example.com", address: "تهران، خیابان نمونه، پلاک ۱" };
  if (!isLive) return d;
  const { data } = await supabase.from("site_settings").select("value").eq("key", "store").maybeSingle();
  return { ...d, ...(data?.value ?? {}) };
}
export async function previewCoupon(code: string, subtotal: number): Promise<number> {
  const { data, error } = await supabase.rpc("preview_coupon", { p_code: code, p_subtotal: subtotal });
  if (error) throw new Error(error.message); return data as number;
}
export interface CheckoutForm { name: string; mobile: string; province: string; city: string; address: string; postal: string; note: string }
export async function placeOrderAndPay(items: { product_id: string; quantity: number }[], shipping: string, coupon: string, f: CheckoutForm, gateway: string) {
  const { data: orderId, error } = await supabase.rpc("place_order", { p_items: items, p_shipping_method: shipping, p_coupon: coupon || null, p_name: f.name, p_mobile: f.mobile, p_province: f.province, p_city: f.city, p_address: f.address, p_postal: f.postal, p_note: f.note });
  if (error) throw new Error(error.message);
  const { data, error: e2 } = await supabase.functions.invoke("payment-request", { body: { order_id: orderId, gateway } });
  if (e2 || !data?.url) {
    let msg = "اتصال به درگاه پرداخت ناموفق بود";
    try { const b = await (e2 as any)?.context?.json?.(); if (b?.error) msg = b.error; } catch { /* ignore */ }
    throw Object.assign(new Error(msg), { orderId });
  }
  return { orderId: orderId as string, url: data.url as string };
}

export async function placeOrderAndPayRetry(orderId: string) {
  const { data, error: e2 } = await supabase.functions.invoke("payment-request", { body: { order_id: orderId, gateway: "online" } });
  if (e2 || !data?.url) {
    let msg = "اتصال به درگاه پرداخت ناموفق بود";
    try { const b = await (e2 as any)?.context?.json?.(); if (b?.error) msg = b.error; } catch { /* ignore */ }
    throw new Error(msg);
  }
  return { url: data.url as string };
}
