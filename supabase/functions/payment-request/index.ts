// POST {order_id}  (Authorization: user JWT). Creates the gateway session for the user's own pending order.
import { admin, cors, startPayment, GatewayCfg } from "../_shared/gateway.ts";
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
  try {
    const sb = admin();
    const jwt = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
    const { data: u } = await sb.auth.getUser(jwt);
    if (!u?.user) return json({ error: "unauthorized" }, 401);
    const { order_id, gateway } = await req.json();
    const { data: sc } = await sb.from("site_settings").select("value").eq("key", "gateway_config").single();
    const allowed = ["online", "snappay"].filter((g) => (sc?.value as Record<string, { enabled: boolean }> | undefined)?.[g]?.enabled);
    const chosen = allowed.includes(gateway) ? gateway : undefined;
    const { data: o } = await sb.from("orders").select("*").eq("id", order_id).eq("user_id", u.user.id).single();
    if (!o) return json({ error: "سفارش یافت نشد" }, 404);
    if (o.payment_status === "paid") return json({ error: "این سفارش قبلاً پرداخت شده است" }, 409);
    if (o.status === "cancelled") return json({ error: "سفارش لغو شده است" }, 409);
    // re-check stock right before sending the user to the gateway
    const { data: items } = await sb.from("order_items").select("product_id, quantity, title").eq("order_id", o.id);
    for (const it of items ?? []) {
      const { data: inv } = await sb.from("inventory").select("quantity").eq("product_id", it.product_id).single();
      if (!inv || inv.quantity < it.quantity) return json({ error: `موجودی «${it.title}» کافی نیست` }, 409);
    }
    const { data: s } = await sb.from("site_settings").select("value").eq("key", "gateway_config").single();
    const cfg = { ...((s?.value ?? { active: "online", sandbox: true }) as GatewayCfg), ...(chosen ? { active: chosen } : {}) } as GatewayCfg;
    const callback = `${Deno.env.get("SUPABASE_URL")}/functions/v1/payment-verify?order=${o.id}`;
    const res = await startPayment(cfg, { orderId: o.id, orderNumber: o.order_number, amountToman: o.total, mobile: o.ship_mobile, callback });
    const { data: pay } = await sb.from("payments").insert({ order_id: o.id, gateway: cfg.active, amount: o.total, authority: res.ok ? res.authority : null, status: res.ok ? "initiated" : "failed" }).select("id").single();
    await sb.from("payment_transactions").insert({ payment_id: pay?.id, order_id: o.id, gateway: cfg.active, event: "request", request: res.request, response: res.response });
    if (!res.ok) return json({ error: "ایجاد تراکنش در درگاه ناموفق بود" }, 502);
    return json({ url: res.url });
  } catch (e) {
    if (String(e.message) === "GATEWAY_NOT_CONFIGURED") return json({ error: "درگاه پرداخت هنوز پیکربندی نشده است" }, 503);
    console.error(e); return json({ error: "خطای داخلی" }, 500);
  }
});
