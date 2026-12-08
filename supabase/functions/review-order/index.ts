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
    const body = await request.json();
    if (body?.action === "list") {
      const pub = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
      const { data: rows, error: listError } = await pub.from("order_reviews")
        .select("rating,comment,created_at,orders(customer_name)").order("created_at", { ascending: false }).limit(200);
      if (listError) throw listError;
      const all = rows ?? [];
      const average = all.length ? all.reduce((sum, row) => sum + row.rating, 0) / all.length : 0;
      const reviews = all.filter((row) => row.comment).slice(0, 12).map((row) => ({
        rating: row.rating,
        comment: row.comment,
        name: String((row.orders as { customer_name?: string } | null)?.customer_name ?? "").trim().split(/\s+/)[0] || "عميل",
        createdAt: row.created_at,
      }));
      return json({ count: all.length, average: Math.round(average * 10) / 10, reviews });
    }
    const { orderCode, phoneLast4, rating, comment = "" } = body;
    const code = String(orderCode ?? "").trim().toUpperCase();
    const last4 = String(phoneLast4 ?? "").replace(/\D/g, "");
    const stars = Number(rating);
    const feedback = String(comment).trim().slice(0, 1000);
    if (!/^\d{1,12}$/.test(code) || last4.length !== 4 || !Number.isInteger(stars) || stars < 1 || stars > 5) {
      return json({ error: "بيانات التقييم غير صحيحة" }, 400);
    }

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: order, error: orderError } = await supabase.from("orders")
      .select("id,customer_phone,status").eq("order_code", code).maybeSingle();
    if (orderError) throw orderError;
    if (!order || !order.customer_phone.endsWith(last4)) return json({ error: "لم نعثر على الطلب" }, 404);
    if (order.status !== "completed") return json({ error: "يمكن تقييم الطلب بعد استلامه فقط" }, 409);

    const { error } = await supabase.from("order_reviews").insert({ order_id: order.id, rating: stars, comment: feedback });
    if (error?.code === "23505") return json({ error: "تم إرسال تقييم لهذا الطلب من قبل" }, 409);
    if (error) throw error;
    return json({ saved: true });
  } catch (error) {
    console.error("review-order failed", error);
    return json({ error: "تعذر حفظ التقييم" }, 500);
  }
});
