import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": Deno.env.get("SITE_ORIGIN") ?? "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, "Content-Type": "application/json" },
});

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const ziinaAccessToken = Deno.env.get("ZIINA_ACCESS_TOKEN");
  const siteUrl = Deno.env.get("SITE_URL");
  if (!supabaseUrl || !serviceKey || !ziinaAccessToken || !siteUrl) {
    return json({ error: "Online checkout is not configured" }, 503);
  }

  try {
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const phone = String(body.phone ?? "").replace(/\D/g, "");
    const items = Array.isArray(body.items) ? body.items : [];
    if (name.length < 2 || name.length > 80 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || phone.length < 8 || phone.length > 15 || items.length < 1 || items.length > 30) {
      return json({ error: "راجع الاسم والبريد والهاتف وأصناف الطلب" }, 400);
    }

    const normalizedItems = items.map((item: Record<string, unknown>) => ({
      id: String(item.id ?? "").slice(0, 80),
      quantity: Number(item.quantity),
      note: String(item.note ?? "").trim().slice(0, 300),
    }));
    if (normalizedItems.some((item) => !item.id || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 30)) {
      return json({ error: "تفاصيل أحد الأصناف غير صحيحة" }, 400);
    }

    const supabase = createClient(supabaseUrl, serviceKey);
    const ids = [...new Set(normalizedItems.map((item) => item.id))];
    const { data: menuItems, error: menuError } = await supabase
      .from("menu_items").select("id,name,price,active,deleted").in("id", ids).eq("active", true).eq("deleted", false);
    if (menuError) throw menuError;
    const productMap = new Map((menuItems ?? []).map((item) => [item.id, item]));
    if (productMap.size !== ids.length) return json({ error: "بعض الأصناف لم تعد متاحة" }, 409);

    const orderItems = normalizedItems.map((item) => {
      const product = productMap.get(item.id)!;
      return {
        product_id: product.id,
        product_name: product.name,
        unit_price: product.price,
        quantity: item.quantity,
        note: item.note,
      };
    });
    const total = Number(orderItems.reduce((sum, item) => sum + Number(item.unit_price) * item.quantity, 0).toFixed(2));
    const { data: orderNumber, error: numberError } = await supabase.rpc("next_order_number");
    if (numberError) throw numberError;
    const orderCode = String(orderNumber);
    const { data: order, error: orderError } = await supabase.from("orders").insert({
      order_number: orderNumber,
      order_code: orderCode,
      customer_name: name,
      customer_email: email,
      customer_phone: phone,
      total,
    }).select("id,order_number,order_code,tracking_token").single();
    if (orderError) throw orderError;

    const { error: itemsError } = await supabase.from("order_items").insert(orderItems.map((item) => ({ ...item, order_id: order.id })));
    if (itemsError) {
      await supabase.from("orders").delete().eq("id", order.id);
      throw itemsError;
    }

    const ziinaResponse = await fetch("https://api-v2.ziina.com/api/payment_intent", {
      method: "POST",
      headers: { Authorization: `Bearer ${ziinaAccessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: Math.round(total * 100),
        currency_code: "AED",
        message: `أونه سوشي · طلب رقم ${order.order_code}`,
        success_url: `${siteUrl.replace(/\/$/, "")}/payment-return.html?order=${encodeURIComponent(order.order_code)}`,
        cancel_url: `${siteUrl.replace(/\/$/, "")}/payment-return.html?order=${encodeURIComponent(order.order_code)}&cancelled=1`,
        failure_url: `${siteUrl.replace(/\/$/, "")}/payment-return.html?order=${encodeURIComponent(order.order_code)}&failed=1`,
        test: Deno.env.get("ZIINA_TEST_MODE") === "true",
      }),
    });
    const paymentIntent = await ziinaResponse.json();
    if (!ziinaResponse.ok || !paymentIntent.id || !paymentIntent.redirect_url) {
      await supabase.from("orders").update({ payment_status: "failed", status: "cancelled" }).eq("id", order.id);
      return json({ error: "تعذر إنشاء رابط الدفع، حاول مجددًا" }, 502);
    }

    const { error: saveIntentError } = await supabase.from("orders").update({ ziina_payment_intent_id: paymentIntent.id }).eq("id", order.id);
    if (saveIntentError) throw saveIntentError;
    return json({ checkoutUrl: paymentIntent.redirect_url, orderCode: order.order_code, trackingToken: order.tracking_token });
  } catch (error) {
    console.error("create-checkout failed", error);
    return json({ error: "تعذر إنشاء الطلب الآن" }, 500);
  }
});
