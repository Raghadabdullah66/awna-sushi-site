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
const validStatuses = new Set(["new", "preparing", "ready", "completed", "cancelled"]);

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const authorization = request.headers.get("Authorization");
    if (!authorization || !anonKey) return json({ error: "سجّل الدخول أولًا" }, 401);

    const authClient = createClient(url, anonKey, { global: { headers: { Authorization: authorization } } });
    const { data: { user }, error: authError } = await authClient.auth.getUser();
    if (authError || !user) return json({ error: "انتهت الجلسة، سجّل الدخول مجددًا" }, 401);

    const admin = createClient(url, serviceKey);
    const { data: staff } = await admin.from("staff_users").select("user_id").eq("user_id", user.id).maybeSingle();
    if (!staff) return json({ error: "هذا الحساب غير مخوّل لإدارة المطعم" }, 403);

    const body = await request.json();
    if (body.action === "list") {
      const { data, error } = await admin.from("orders")
        .select("id,order_number,order_code,customer_name,customer_phone,customer_email,total,status,created_at,order_items(product_name,quantity,note,unit_price),order_reviews(rating,comment)")
        .order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      return json({ orders: data ?? [] });
    }

    if (body.action === "update-status") {
      const orderId = String(body.orderId ?? "");
      const status = String(body.status ?? "");
      if (!validStatuses.has(status)) return json({ error: "حالة الطلب غير صالحة" }, 400);
      const { data: order, error: lookupError } = await admin.from("orders")
        .select("id,status").eq("id", orderId).maybeSingle();
      if (lookupError) throw lookupError;
      if (!order) return json({ error: "الطلب غير موجود" }, 404);
      const { error } = await admin.from("orders").update({ status, updated_at: new Date().toISOString() }).eq("id", orderId);
      if (error) throw error;
      return json({ saved: true });
    }

    if (body.action === "delete-order") {
      const orderId = String(body.orderId ?? "");
      if (!orderId) return json({ error: "Order id required" }, 400);
      const { error } = await admin.from("orders").delete().eq("id", orderId);
      if (error) throw error;
      return json({ deleted: true });
    }

    if (body.action === "save-menu") {
      if (!Array.isArray(body.products) || body.products.length > 100) return json({ error: "قائمة المنتجات غير صالحة" }, 400);
      const rows = body.products.map((product: Record<string, unknown>, index: number) => ({
        id: String(product.id ?? "").slice(0, 80),
        name: String(product.name ?? "").trim().slice(0, 80),
        category: String(product.category ?? ""),
        price: Number(product.price),
        base_price: Number(product.basePrice ?? product.price),
        price_label: String(product.priceLabel ?? "").slice(0, 300),
        image_url: String(product.image ?? "").slice(0, String(product.image ?? "").startsWith("data:image/") ? 400000 : 2000),
        active: product.available !== false,
        deleted: product.deleted === true,
        sort_order: index,
        updated_at: new Date().toISOString(),
      }));
      if (rows.some((row) => !row.id || !row.name || !row.image_url || !Number.isFinite(row.price) || row.price < 0 || !["sushi", "ramen", "salad", "sides", "drink", "dessert"].includes(row.category))) {
        return json({ error: "تأكد من أسماء وأسعار وفئات وصور المنتجات" }, 400);
      }
      const { error } = await admin.from("menu_items").upsert(rows);
      if (error) throw error;
      return json({ saved: rows.length });
    }

    if (body.action === "stats") {
      const { data, error } = await admin.from("order_reviews").select("rating");
      if (error) throw error;
      const ratings = data ?? [];
      const average = ratings.length ? ratings.reduce((sum, item) => sum + item.rating, 0) / ratings.length : null;
      return json({ average, count: ratings.length });
    }
    return json({ error: "عملية غير معروفة" }, 400);
  } catch (error) {
    console.error("admin-orders failed", error);
    return json({ error: "تعذر إكمال العملية" }, 500);
  }
});
