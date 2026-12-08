// Migra dados/goguen.json para o Supabase (incluindo upload das fotos base64)
import fs from "node:fs";
import path from "node:path";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const OWNER_USER_ID = process.env.OWNER_USER_ID;

if (!SUPABASE_URL || !SERVICE_KEY || !OWNER_USER_ID) {
  console.error("Defina SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY e OWNER_USER_ID.");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY);
const raw = JSON.parse(fs.readFileSync(path.resolve("scripts/goguen.json"), "utf8"));

async function main() {
  // 1. Criar loja inicial
  const { data: store, error: storeErr } = await supabase
    .from("stores")
    .upsert({
      owner_id: OWNER_USER_ID,
      slug: "goguen-colecionaveis",
      name: "Goguen Colecionáveis",
      whatsapp: String(raw.catalogWhatsApp || ""),
    }, { onConflict: "slug" })
    .select()
    .single();

  if (storeErr) throw storeErr;
  console.log("Loja criada/atualizada:", store.name, store.id);

  // 2. Categorias
  for (const cat of raw.categories || []) {
    await supabase.from("categories").upsert({ store_id: store.id, name: cat }, { onConflict: "store_id,name" });
  }

  // 3. Canais de precificação
  for (const ch of raw.pricingChannels || []) {
    await supabase.from("pricing_channels").insert({
      store_id: store.id,
      name: ch.name,
      fee: ch.fee || 0,
      fixed: ch.fixed || 0,
      shipping: ch.shipping || 0,
      extra: ch.extra || 0,
      note: ch.note || "",
    });
  }

  // 4. Produtos + Upload de imagem Base64 para Storage
  const legacyToUuid = {};
  for (const p of raw.products || []) {
    let imageUrl = "";
    if (p.image && p.image.startsWith("data:image/")) {
      const match = p.image.match(/^data:image\/(\w+);base64,(.+)$/);
      if (match) {
        const ext = match[1] === "jpeg" ? "jpg" : match[1];
        const buffer = Buffer.from(match[2], "base64");
        const filePath = `${store.id}/${p.sku || p.id}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("product-images")
          .upload(filePath, buffer, { contentType: `image/${match[1]}`, upsert: true });
        if (!upErr) {
          const { data: pub } = supabase.storage.from("product-images").getPublicUrl(filePath);
          imageUrl = pub.publicUrl;
        }
      }
    }

    const { data: inserted, error: prodErr } = await supabase
      .from("products")
      .insert({
        store_id: store.id,
        category_name: p.category || "GERAL",
        subcategory: p.subcategory || "",
        name: p.name,
        sku: p.sku || "",
        qty: p.qty || 0,
        min_qty: p.min || 1,
        cost: p.cost || 0,
        inbound_freight: p.inboundFreight || 0,
        supplies: p.supplies || 0,
        outbound_freight: p.outboundFreight || 0,
        sale_price: p.sale || 0,
        image_url: imageUrl,
        notes: p.notes || "",
      })
      .select()
      .single();

    if (prodErr) throw prodErr;
    legacyToUuid[p.id] = inserted.id;
    console.log("Produto migrado:", inserted.name);
  }

  // 5. Movimentações
  for (const m of raw.movements || []) {
    await supabase.from("movements").insert({
      store_id: store.id,
      product_id: legacyToUuid[m.productId] || null,
      date: m.date,
      type: m.type,
      qty: m.qty,
      note: m.note || "",
    });
  }

  console.log("Migração concluída com sucesso!");
}

main().catch((err) => { console.error(err); process.exit(1); });
