// Shared gateway adapters. Secrets come ONLY from Edge Function secrets (Deno.env), never from DB/frontend.
// Two gateways:
//  - "online"  : درگاه پرداخت آنلاین زرین‌پال (v4)  https://docs.zarinpal.com/paymentGateway/
//  - "snappay" : اسنپ‌پی (BNPL) — Self-CMS Technical Documentation v2.1
//                POST /api/online/v1/oauth/token        (Basic auth client credentials)
//                POST /api/online/payment/v1/token      -> paymentPageUrl
//                callback: HTTP POST to returnURL
//                POST /api/online/payment/v1/verify  +  /api/online/payment/v1/settle
// NOTE: SnappPay amounts are RIAL; ZarinPal is called in Rial too. DB is TOMAN. The ONLY ×10 point is toRial().
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

export const admin = () =>
  createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

export const cors = {
  "Access-Control-Allow-Origin": Deno.env.get("SITE_URL") ?? "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
export const toRial = (toman: number) => toman * 10; // DB is Toman; gateways are Rial. The ONLY conversion point.

export type GatewayId = "online" | "snappay";
export type GatewayCfg = { active: GatewayId; sandbox: boolean };

// ---------- SnappPay helpers ----------
const SP_OAUTH = "/api/online/v1/oauth/token";
const SP_TOKEN = "/api/online/payment/v1/token";
const SP_VERIFY = "/api/online/payment/v1/verify";
const SP_SETTLE = "/api/online/payment/v1/settle";
const SP_STATUS = "/api/online/payment/v1/status";

type SpCfg = { baseUrl: string; clientId: string; clientSecret: string; username: string; password: string; sandbox: boolean };
const spCfg = (sandbox: boolean): SpCfg => ({
  // Production is api.snapppay.ir; the STAGE base URL is provided by SnappPay ops -- override with SNAPPPAY_BASE_URL if needed.
  baseUrl: Deno.env.get("SNAPPPAY_BASE_URL") ?? (sandbox ? "https://stage.snapppay.ir" : "https://api.snapppay.ir"),
  clientId: Deno.env.get("SNAPPPAY_CLIENT_ID")!,
  clientSecret: Deno.env.get("SNAPPPAY_CLIENT_SECRET")!,
  username: Deno.env.get("SNAPPPAY_USERNAME")!,
  password: Deno.env.get("SNAPPPAY_PASSWORD")!,
  sandbox,
});

async function spBearerToken(c: SpCfg): Promise<string> {
  const basic = btoa(`${c.clientId}:${c.clientSecret}`);
  const r = await fetch(`${c.baseUrl}${SP_OAUTH}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Basic ${basic}` },
    body: JSON.stringify({ grant_type: "client_credentials", username: c.username, password: c.password }),
  });
  const j = await r.json();
  if (!j?.access_token) throw new Error(`SNAPPPAY_OAUTH: ${JSON.stringify(j).slice(0, 300)}`);
  return j.access_token as string;
}

// ---------- ZarinPal ----------
const zpBase = (sandbox: boolean) => (sandbox ? "https://sandbox.zarinpal.com" : "https://payment.zarinpal.com");

export type StartResult =
  | { ok: true; authority: string; url: string; request: unknown; response: unknown }
  | { ok: false; request: unknown; response: unknown };

export async function startPayment(cfg: GatewayCfg, o: { orderId: string; orderNumber: number; amountToman: number; mobile: string; callback: string }): Promise<StartResult> {
  if (cfg.active === "snappay") {
    const c = spCfg(cfg.sandbox);
    if (!c.clientId || !c.username) throw new Error("GATEWAY_NOT_CONFIGURED");
    const req = {
      amount: toRial(o.amountToman),
      mobile: o.mobile,
      callbackUrl: o.callback, // SnappPay POSTs the result here
      purchaseIntent: "SNAPP_PAY",
      orderUniqueId: String(o.orderNumber),
      description: `سفارش شماره ${o.orderNumber}`,
    };
    try {
      const bearer = await spBearerToken(c);
      const r = await fetch(`${c.baseUrl}${SP_TOKEN}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${bearer}` },
        body: JSON.stringify(req),
      });
      const j = await r.json();
      const url: string | undefined = j?.paymentPageUrl ?? j?.redirectUrl ?? j?.data?.paymentPageUrl;
      const token: string | undefined = j?.paymentToken ?? j?.data?.paymentToken;
      if (!url || !token) return { ok: false as const, request: req, response: j };
      return { ok: true as const, authority: token, url, request: req, response: j };
    } catch (e) {
      return { ok: false as const, request: req, response: { error: String(e).slice(0, 300) } };
    }
  }
  // online = ZarinPal v4
  const merchant = Deno.env.get("ZARINPAL_MERCHANT_ID");
  if (!merchant) throw new Error("GATEWAY_NOT_CONFIGURED");
  const req = { merchant_id: merchant, amount: toRial(o.amountToman), currency: "IRR", callback_url: o.callback,
    description: `سفارش شماره ${o.orderNumber}`, metadata: { mobile: o.mobile, order_id: String(o.orderNumber) } };
  const r = await fetch(`${zpBase(cfg.sandbox)}/pg/v4/payment/request.json`, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(req) });
  const j = await r.json();
  if (j?.data?.code !== 100) return { ok: false as const, request: { ...req, merchant_id: "***" }, response: j };
  return { ok: true as const, authority: j.data.authority as string, url: `${zpBase(cfg.sandbox)}/pg/StartPay/${j.data.authority}`, request: { ...req, merchant_id: "***" }, response: j };
}

export type VerifyResult = { ok: boolean; ref: string | null; pan: string | null; settled?: boolean; response: unknown };

export async function verifyPayment(cfg: GatewayCfg, o: { authority: string; orderId: string; amountToman: number }): Promise<VerifyResult> {
  if (cfg.active === "snappay") {
    const c = spCfg(cfg.sandbox);
    try {
      const bearer = await spBearerToken(c);
      const h = { "Content-Type": "application/json", Authorization: `Bearer ${bearer}` };
      // 1) verify (single-execution per docs; amount must match)
      const v = await (await fetch(`${c.baseUrl}${SP_VERIFY}`, { method: "POST", headers: h, body: JSON.stringify({ paymentToken: o.authority }) })).json();
      // 2) settle — required by docs §12 to release the money
      const s = await (await fetch(`${c.baseUrl}${SP_SETTLE}`, { method: "POST", headers: h, body: JSON.stringify({ paymentToken: o.authority }) })).json();
      const spOk = v?.status === "VERIFY" || v?.status === "SETTLE" || v?.state === "VERIFY" || v?.state === "SETTLE";
      const settled = s?.status === "SETTLE" || s?.state === "SETTLE" || v?.status === "SETTLE";
      const ref = String(v?.transactionId ?? s?.transactionId ?? v?.referenceNumber ?? "") || null;
      return { ok: spOk, ref, pan: v?.cardPan ?? null, settled, response: { verify: v, settle: s } };
    } catch (e) {
      return { ok: false, ref: null, pan: null, response: { error: String(e).slice(0, 300) } };
    }
  }
  const req = { merchant_id: Deno.env.get("ZARINPAL_MERCHANT_ID"), amount: toRial(o.amountToman), authority: o.authority };
  const r = await fetch(`${zpBase(cfg.sandbox)}/pg/v4/payment/verify.json`, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(req) });
  const j = await r.json();
  const code = j?.data?.code; // 100 = verified now, 101 = already verified
  return { ok: code === 100 || code === 101, ref: j?.data?.ref_id ? String(j.data.ref_id) : null, pan: j?.data?.card_pan ?? null, response: j };
}
