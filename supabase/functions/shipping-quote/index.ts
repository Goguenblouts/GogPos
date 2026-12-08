// Edge Function (Deno / Supabase) — Cotação de frete segura (Melhor Envio)
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { from_zip, to_zip, products } = await req.json();
    const token = Deno.env.get("MELHOR_ENVIO_TOKEN");

    if (!token) {
      return new Response(JSON.stringify({ error: "MELHOR_ENVIO_TOKEN não configurado" }), { status: 400, headers: corsHeaders });
    }

    const res = await fetch("https://melhorenvio.com.br/api/v2/me/shipment/calculate", {
      method: "POST",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`,
        "User-Agent": "GogPos (contato@seudominio.com)",
      },
      body: JSON.stringify({
        from: { postal_code: from_zip.replace(/\D/g, "") },
        to: { postal_code: to_zip.replace(/\D/g, "") },
        products: products.map((p: { id: string; qty: number; price: number }) => ({
          id: p.id,
          width: 15,
          height: 20,
          length: 15,
          weight: 0.5,
          insurance_value: p.price,
          quantity: p.qty,
        })),
      }),
    });

    const data = await res.json();
    const quotes = Array.isArray(data)
      ? data.filter((q) => !q.error).map((q) => ({
          id: q.id,
          name: `${q.company?.name || ""} ${q.name}`.trim(),
          price: Number(q.price),
          delivery_time: q.delivery_time,
        }))
      : [];

    return new Response(JSON.stringify({ quotes }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: corsHeaders });
  }
});
