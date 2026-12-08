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
  if (!supabaseUrl || !serviceKey) {
    return json({ error: "Ordering is not configured" }, 503);
  }

  try {
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const phone = String(body.phone ?? "").replace(/\D/g, "");
    const items = Array.isArray(body.items) ? body.items : [];
    if (name.length < 2 || name.length > 80 || phone.length < 8 || phone.length > 15 || items.length < 1 || items.length > 30) {
      return json({ error: "راجع الاسم والهاتف وأصناف الطلب" }, 400);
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
      customer_phone: phone,
      total,
      status: "new",
    }).select("id,order_code").single();
    if (orderError) throw orderError;

    const { error: itemsError } = await supabase.from("order_items").insert(orderItems.map((item) => ({ ...item, order_id: order.id })));
    if (itemsError) {
      await supabase.from("orders").delete().eq("id", order.id);
      throw itemsError;
    }

    return json({ orderCode: order.order_code });
  } catch (error) {
    console.error("place-order failed", error);
    return json({ error: "تعذر إرسال الطلب الآن" }, 500);
  }
});
