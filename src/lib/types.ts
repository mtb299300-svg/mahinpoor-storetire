export type Kind = "passenger" | "truck";
export interface Brand { id: string; name: string; slug: string; country: string | null; is_iranian: boolean; logo_url?: string | null }
export interface Spec { width: number | null; aspect_ratio: number | null; rim_diameter: number | null; size_label: string; load_index: string | null; speed_rating: string | null; country: string | null; dot_date: string | null; season: string | null; vehicle_type: string | null; position: string | null; usage_type: string | null }
export interface Product {
  id: string; slug: string; title: string; kind: Kind; model: string | null; description: string | null;
  price: number; sale_price: number | null; rating: number; sold_count: number; created_at: string; is_active: boolean;
  brand: Brand; spec: Spec; images: string[]; stock: number; low_threshold: number;
}
export interface ShippingMethod { id: string; name: string; cost: number; free_over: number | null; eta_text: string | null }
export interface OrderRow {
  id: string; order_number: number; status: string; payment_status: string; subtotal: number; discount: number; shipping_cost: number; tax: number; total: number;
  ship_name: string; ship_mobile: string; ship_province: string | null; ship_city: string | null; ship_address: string; ship_postal: string;
  tracking_code: string | null; estimated_delivery: string | null; created_at: string; internal_note?: string | null; user_id?: string;
}
export interface OrderItem { id: string; product_id: string; title: string; size_label: string | null; unit_price: number; quantity: number; line_total: number }
export const STATUS_FA: Record<string, string> = {
  pending_payment: "در انتظار پرداخت", paid: "پرداخت شده", processing: "در حال پردازش", ready_to_ship: "آماده ارسال",
  shipped: "ارسال شده", delivered: "تحویل داده شده", cancelled: "لغو شده", returned: "مرجوع شده",
};
export const STATUS_COLOR: Record<string, string> = {
  pending_payment: "bg-amber-100 text-amber-800", paid: "bg-emerald-100 text-emerald-800", processing: "bg-blue-100 text-blue-800",
  ready_to_ship: "bg-indigo-100 text-indigo-800", shipped: "bg-cyan-100 text-cyan-800", delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800", returned: "bg-zinc-200 text-zinc-700",
};
export const effPrice = (p: Product) => p.sale_price ?? p.price;
export const discountPct = (p: Product) => (p.sale_price ? Math.round((1 - p.sale_price / p.price) * 100) : 0);
