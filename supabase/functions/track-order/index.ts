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
  try {
    const { orderCode, phoneLast4 } = await request.json();
    const code = String(orderCode ?? "").trim().toUpperCase();
    const last4 = String(phoneLast4 ?? "").replace(/\D/g, "");
    if (!/^\d{1,12}$/.test(code) || last4.length !== 4) return json({ error: "أدخل رقم الطلب وآخر ٤ أرقام من الهاتف" }, 400);

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: order, error } = await supabase.from("orders")
      .select("id,order_code,customer_phone,total,payment_status,status,created_at")
      .eq("order_code", code).maybeSingle();
    if (error) throw error;
    if (!order || !order.customer_phone.endsWith(last4)) return json({ error: "لم نعثر على الطلب. تحقق من الرقم والهاتف." }, 404);

    const { data: items, error: itemsError } = await supabase.from("order_items")
      .select("product_name,quantity,note").eq("order_id", order.id);
    if (itemsError) throw itemsError;
    return json({
      orderCode: order.order_code,
      total: order.total,
      paymentStatus: order.payment_status,
      status: order.status,
      items: (items ?? []).map((item) => ({ name: item.product_name, quantity: item.quantity, note: item.note })),
    });
  } catch (error) {
    console.error("track-order failed", error);
    return json({ error: "تعذر جلب حالة الطلب" }, 500);
  }
});
