import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const hex = (bytes: Uint8Array) => [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
const constantTimeEqual = (left: string, right: string) => {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return difference === 0;
};

Deno.serve(async (request) => {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const secret = Deno.env.get("ZIINA_WEBHOOK_SECRET");
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!secret || !url || !serviceKey) return new Response("Webhook is not configured", { status: 503 });

  try {
    const rawBody = await request.text();
    const signature = request.headers.get("X-Hmac-Signature");
    if (!signature) return new Response("Missing signature", { status: 401 });
    const hmacKey = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const expected = hex(new Uint8Array(await crypto.subtle.sign("HMAC", hmacKey, new TextEncoder().encode(rawBody))));
    if (!constantTimeEqual(expected.toLowerCase(), signature.toLowerCase())) return new Response("Invalid signature", { status: 401 });

    const event = JSON.parse(rawBody);
    if (event.event !== "payment_intent.status.updated" || !event.data?.id) return new Response("Ignored", { status: 200 });
    const intent = event.data;
    const supabase = createClient(url, serviceKey);
    const { data: order, error: orderError } = await supabase.from("orders")
      .select("id,total,payment_status").eq("ziina_payment_intent_id", intent.id).maybeSingle();
    if (orderError) throw orderError;
    if (!order) return new Response("Order not found", { status: 404 });
    if (intent.currency_code !== "AED" || Number(order.total) * 100 !== Number(intent.amount)) {
      return new Response("Payment amount mismatch", { status: 409 });
    }
    if (order.payment_status === "paid") return new Response("Already processed", { status: 200 });

    if (intent.status === "completed") {
      const { error } = await supabase.from("orders").update({
        payment_status: "paid",
        status: "new",
        updated_at: new Date().toISOString(),
      }).eq("id", order.id);
      if (error) throw error;
    } else if (["failed", "canceled"].includes(intent.status)) {
      const { error } = await supabase.from("orders").update({
        payment_status: "failed",
        status: "cancelled",
        updated_at: new Date().toISOString(),
      }).eq("id", order.id);
      if (error) throw error;
    }
    return new Response("OK", { status: 200 });
  } catch (error) {
    console.error("ziina-webhook failed", error);
    return new Response("Webhook processing failed", { status: 500 });
  }
});
