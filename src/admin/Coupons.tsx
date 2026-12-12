import Crud from "./Crud";
export default () => <Crud table="coupons" title="کدهای تخفیف" fields={[
  { key: "code", label: "کد" }, { key: "type", label: "نوع", type: "select", options: [["percent", "درصدی"], ["fixed", "مبلغ ثابت (تومان)"]], def: "percent" },
  { key: "value", label: "مقدار (درصد یا تومان)", type: "number" }, { key: "min_purchase", label: "حداقل خرید (تومان)", type: "number" }, { key: "max_discount", label: "سقف تخفیف (تومان)", type: "number" },
  { key: "usage_limit", label: "سقف تعداد استفاده", type: "number", def: "" }, { key: "used_count", label: "استفاده‌شده", type: "number", list: true }, { key: "expires_at", label: "تاریخ انقضا", type: "date", def: "" }, { key: "is_active", label: "فعال", type: "bool" }]}
  transform={(r) => { const { used_count, ...rest } = r; void used_count; return { ...rest, code: String(rest.code).trim().toUpperCase(), expires_at: rest.expires_at ? new Date(String(rest.expires_at)).toISOString() : null }; }} />;
