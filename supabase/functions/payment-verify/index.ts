// Gateway callback (deploy with --no-verify-jwt). NEVER trusts query params for success: always verifies with the gateway,
// compares amount/order from OUR database, and finalizes idempotently via finalize_payment().
// ZarinPal ("online"): callback comes as GET with ?Authority=&Status=   (Status=NOK = cancelled/failed)
// SnappPay ("snappay"): callback comes as HTTP POST form/JSON to returnURL with transactionId + paymentToken + state
import { admin, verifyPayment, GatewayCfg } from "../_shared/gateway.ts";

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const site = Deno.env.get("SITE_URL") ?? "";
  const orderId = url.searchParams.get("order") ?? "";
  const back = (status: string) => Response.redirect(`${site}/order/${orderId}?pay=${status}`, 303);
  try {
    const sb = admin();
    let authority = url.searchParams.get("Authority") ?? "";
    let gwStatus = url.searchParams.get("Status") ?? "";

    if (req.method === "POST") {
      // SnappPay callback: try form-encoded, then JSON
      const ct = req.headers.get("content-type") ?? "";
      let f: Record<string, string> = {};
      if (ct.includes("form")) { const fd = await req.formData(); f = Object.fromEntries([...fd.entries()].map(([k, v]) => [k, String(v)])); }
      else { try { f = (await req.json()) as Record<string, string>; } catch { /* ignore */ } }
      authority = f.paymentToken ?? f.token ?? f.Authority ?? authority;
      gwStatus = f.state ?? f.status ?? f.Status ?? gwStatus;
    }

    const { data: o } = await sb.from("orders").select("id,total,payment_status").eq("id", orderId).single();
    if (!o || !authority) return back("invalid");
    const { data: pay } = await sb.from("payments").select("*").eq("order_id", orderId).eq("authority", authority).single();
    if (!pay) return back("invalid");                 // token/authority must belong to this order
    if (o.payment_status === "paid" || pay.status === "paid") return back("success"); // duplicate callback
    if (pay.amount !== o.total) { await sb.from("payment_transactions").insert({ payment_id: pay.id, order_id: o.id, event: "amount_mismatch" }); return back("failed"); }
    const { data: s } = await sb.from("site_settings").select("value").eq("key", "gateway_config").single();
    const cfg = { ...(s?.value as GatewayCfg), active: pay.gateway } as GatewayCfg;

    // user cancelled / failed at the gateway (NEVER treat SnappPay "VERIFY"/paid states as failure)
    const cancelled = pay.gateway === "snappay"
      ? ["CANCEL", "FAILED", "REVERT", "EXPIRED"].includes((gwStatus || "").toUpperCase())
      : gwStatus === "NOK";
    if (cancelled) {
      await sb.from("payments").update({ status: "cancelled" }).eq("id", pay.id).neq("status", "paid");
      await sb.from("payment_transactions").insert({ payment_id: pay.id, order_id: o.id, gateway: pay.gateway, event: "cancelled", response: { status: gwStatus } });
      return back("cancelled");
    }

    const v = await verifyPayment(cfg, { authority, orderId, amountToman: o.total });
    await sb.from("payment_transactions").insert({ payment_id: pay.id, order_id: o.id, gateway: pay.gateway, event: "verify", response: v.response });
    if (!v.ok) { await sb.from("payments").update({ status: "failed" }).eq("id", pay.id).neq("status", "paid"); return back("failed"); }
    const { data: r, error } = await sb.rpc("finalize_payment", { p_order: orderId, p_authority: authority, p_ref: v.ref, p_pan: v.pan });
    if (error) { console.error(error); return back("verify_error"); }
    return back(r === "paid_stock_conflict" ? "success_review" : "success");
  } catch (e) { console.error(e); return back("error"); }
});
