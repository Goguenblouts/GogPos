// Edge Function (Deno / Supabase) — Checkout seguro no servidor
// Deploy: supabase functions deploy checkout-pix
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { store_slug, customer, items, shipping_cost = 0, shipping_service = "", channel = "site" } = await req.json();

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // 1. Buscar loja
    const { data: store, error: storeErr } = await supabase
      .from("stores")
      .select("id, name, whatsapp")
      .eq("slug", store_slug)
      .single();

    if (storeErr || !store) {
      return new Response(JSON.stringify({ error: "Loja não encontrada" }), { status: 404, headers: corsHeaders });
    }

    // 2. Validar preços e estoque diretamente no banco (nunca confiar no preço do navegador)
    const productIds = items.map((i: { product_id: string }) => i.product_id);
    const { data: dbProducts } = await supabase
      .from("products")
      .select("id, name, sale_price, qty")
      .eq("store_id", store.id)
      .in("id", productIds);

    let subtotal = 0;
    const verifiedItems = [];

    for (const item of items) {
      const prod = dbProducts?.find((p) => p.id === item.product_id);
      if (!prod || prod.qty < item.qty) {
        return new Response(
          JSON.stringify({ error: `Estoque insuficiente para ${prod?.name || "item"}` }),
          { status: 400, headers: corsHeaders }
        );
      }
      const lineTotal = Number(prod.sale_price) * Number(item.qty);
      subtotal += lineTotal;
      verifiedItems.push({ product_id: prod.id, name: prod.name, qty: item.qty, unit_price: prod.sale_price });
    }

    const total = subtotal + Number(shipping_cost);

    // 3. Registrar pedido no banco
    const { data: order, error: orderErr } = await supabase
      .from("orders")
      .insert({
        store_id: store.id,
        customer_name: customer.name,
        customer_whatsapp: customer.whatsapp,
        customer_zip: customer.zip || "",
        customer_address: customer.address || "",
        checkout_channel: channel,
        payment_status: "pending",
        shipping_service,
        shipping_cost,
        subtotal,
        total,
        items: verifiedItems,
      })
      .select()
      .single();

    if (orderErr) throw orderErr;

    // 4. Se for pagamento no site, chamar Mercado Pago com token secreto do servidor
    let payment = null;
    const mpToken = Deno.env.get("MP_ACCESS_TOKEN");
    if (channel === "site" && mpToken) {
      const mpRes = await fetch("https://api.mercadopago.com/v1/payments", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${mpToken}`,
          "Content-Type": "application/json",
          "X-Idempotency-Key": order.id,
        },
        body: JSON.stringify({
          transaction_amount: Number(total.toFixed(2)),
          description: `Pedido #${order.order_code} - ${store.name}`,
          payment_method_id: "pix",
          payer: { email: customer.email || "cliente@vitrine.local", first_name: customer.name },
          external_reference: order.id,
        }),
      });
      const mpData = await mpRes.json();
      payment = {
        id: mpData.id,
        qr_code: mpData.point_of_interaction?.transaction_data?.qr_code,
        qr_code_base64: mpData.point_of_interaction?.transaction_data?.qr_code_base64,
        ticket_url: mpData.point_of_interaction?.transaction_data?.ticket_url,
      };
      if (mpData.id) {
        await supabase.from("orders").update({ payment_provider_id: String(mpData.id) }).eq("id", order.id);
      }
    }

    return new Response(JSON.stringify({ order, payment }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: corsHeaders });
  }
});
