// Testes não dependem de arquivo .env; em desenvolvimento/produção, carrega as variáveis locais.
if (process.env.NODE_ENV !== "test") {
  await import("dotenv/config");
}
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { createClient } from "@supabase/supabase-js";
import {
  getShippingProviderStatus,
  assertShippingProviderAvailable,
} from "./shipping/index.js";
import { quoteShipping, verifyShippingQuote } from "./shipping/quote.js";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITE_ROOT = path.resolve(__dirname, "..");
const PORT = Number(process.env.PORT || 3000);
const BASE_URL = String(
  process.env.BASE_URL || `http://localhost:${PORT}`,
).replace(/\/+$/, "");
const MP_ACCESS_TOKEN = process.env.MP_ACCESS_TOKEN || "";
const MP_WEBHOOK_SECRET = process.env.MP_WEBHOOK_SECRET || "";
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || "";
const baseUrlConfigured =
  process.env.VERCEL !== "1" || /^https:\/\//i.test(BASE_URL);
const SUPABASE_URL = process.env.SUPABASE_URL || "";
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY);
const supabase = supabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: { headers: { "X-Client-Info": "passo-labs-vercel-api" } },
    })
  : null;
const SHOE_SIZES = new Set([34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44]);
const SHIPPING_FREE_FROM = 29900;
const SHIPPING_FEE = 1990;
const COUPONS = Object.freeze({
  PASSO2026: { type: "percent", value: 10, label: "10% de desconto" },
  BEMVINDO5: { type: "percent", value: 5, label: "5% de desconto" },
  FRETEGRATIS: { type: "shipping", value: 100, label: "Frete grátis" },
});
const STATES = new Set(
  "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(
    " ",
  ),
);
const PRODUCT_IMAGES = {
  1: [
    "assets/images/produtos/breeze-knit/tenis-01.webp",
    "assets/images/produtos/breeze-knit/tenis-02.webp",
    "assets/images/produtos/breeze-knit/tenis-03.webp",
  ],
  2: [
    "assets/images/produtos/cloud-walk/tenis-04.webp",
    "assets/images/produtos/cloud-walk/tenis-05.webp",
    "assets/images/produtos/cloud-walk/tenis-06.webp",
  ],
  3: [
    "assets/images/produtos/daily-ease/tenis-07.webp",
    "assets/images/produtos/daily-ease/tenis-08.webp",
    "assets/images/produtos/daily-ease/tenis-09.webp",
  ],
  4: [
    "assets/images/produtos/move-air/tenis-10.webp",
    "assets/images/produtos/move-air/tenis-11.webp",
    "assets/images/produtos/move-air/tenis-12.webp",
  ],
  5: [
    "assets/images/produtos/pace-pro/tenis-13.webp",
    "assets/images/produtos/pace-pro/tenis-14.webp",
    "assets/images/produtos/pace-pro/tenis-15.webp",
  ],
  6: [
    "assets/images/produtos/terra-move/tenis-16.webp",
    "assets/images/produtos/terra-move/tenis-17.webp",
    "assets/images/produtos/terra-move/tenis-18.webp",
  ],
  7: [
    "assets/images/produtos/trail-flex/tenis-19.webp",
    "assets/images/produtos/trail-flex/tenis-20.webp",
    "assets/images/produtos/trail-flex/tenis-21.webp",
  ],
  8: [
    "assets/images/produtos/urban-flow/tenis-22.webp",
    "assets/images/produtos/urban-flow/tenis-23.webp",
    "assets/images/produtos/urban-flow/tenis-24.webp",
  ],
};
const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: false,
  }),
);
app.use(express.json({ limit: "32kb", type: "application/json" }));
app.use(
  "/api/orders",
  rateLimit({
    windowMs: 60000,
    limit: 12,
    standardHeaders: true,
    legacyHeaders: false,
  }),
);
app.use(
  "/api/shipping/quote",
  rateLimit({
    windowMs: 60000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
  }),
);
app.use(
  "/api/order-status",
  rateLimit({
    windowMs: 60000,
    limit: 60,
    standardHeaders: true,
    legacyHeaders: false,
  }),
);
app.use(
  "/api/products/:productId/variants",
  rateLimit({
    windowMs: 60000,
    limit: 60,
    standardHeaders: true,
    legacyHeaders: false,
  }),
);
app.use(
  "/api/products/:productId/reviews",
  rateLimit({
    windowMs: 60000,
    limit: 12,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Muitas solicitações de avaliação. Aguarde um minuto." },
  }),
);
app.use(
  "/api/chatbot",
  rateLimit({
    windowMs: 60000,
    limit: 15,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: "Limite de mensagens atingido. Tente novamente em instantes.",
    },
  }),
);
app.use(
  "/api/driver",
  rateLimit({
    windowMs: 60000,
    limit: 120,
    standardHeaders: true,
    legacyHeaders: false,
  }),
);
app.use(
  "/api/admin/drivers",
  rateLimit({
    windowMs: 60000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
  }),
);
const now = () => new Date().toISOString();
const money = (cents) => Number((cents / 100).toFixed(2));
const safeString = (value, max = 160) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";
const isUuid = (value) =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
const requireServices = (res) => {
  if (!supabase) {
    res.status(503).json({
      code: "SUPABASE_NOT_CONFIGURED",
      error:
        "Banco de dados indisponível. Configure SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY na Vercel.",
    });
    return false;
  }
  if (
    !MP_ACCESS_TOKEN ||
    !baseUrlConfigured ||
    (process.env.VERCEL === "1" && !MP_WEBHOOK_SECRET)
  ) {
    res.status(503).json({
      code: "PAYMENT_NOT_CONFIGURED",
      error:
        "Pagamento indisponível. Configure MP_ACCESS_TOKEN, MP_WEBHOOK_SECRET e BASE_URL HTTPS nas variáveis da Vercel.",
    });
    return false;
  }
  return true;
};
function validateCustomer(input) {
  const c = input && typeof input === "object" ? input : {};
  const customer = {
    name: safeString(c.name, 120),
    email: safeString(c.email, 180).toLowerCase(),
    phone: String(c.phone || "")
      .replace(/\D/g, "")
      .slice(0, 11),
    cep: String(c.cep || "")
      .replace(/\D/g, "")
      .slice(0, 8),
    state: safeString(c.state, 2).toUpperCase(),
    address: safeString(c.address, 180),
    number: safeString(c.number, 30),
    complement: safeString(c.complement, 100),
    neighborhood: safeString(c.neighborhood, 100),
    city: safeString(c.city, 100),
  };
  const errors = [];
  if (customer.name.length < 3 || customer.name.split(/\s+/).length < 2)
    errors.push("Informe nome e sobrenome.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email))
    errors.push("Informe um e-mail válido.");
  if (customer.phone.length < 10 || customer.phone.length > 11)
    errors.push("Informe um celular com DDD.");
  if (customer.cep.length !== 8) errors.push("Informe um CEP válido.");
  if (!STATES.has(customer.state)) errors.push("Selecione um estado válido.");
  if (
    !customer.address ||
    !customer.number ||
    !customer.neighborhood ||
    !customer.city
  )
    errors.push("Preencha os dados obrigatórios de entrega.");
  return { customer, errors };
}
async function buildItems(input) {
  if (!Array.isArray(input) || input.length < 1 || input.length > 20)
    throw new Error("Sua sacola está vazia ou contém itens inválidos.");
  const seen = new Set();
  const normalized = input.map((line) => {
    const id = Number(line?.id),
      qty = Number(line?.qty);
    const colorIndex = Number.isInteger(Number(line?.colorIndex))
      ? Number(line.colorIndex)
      : 0;
    const size = Number(line?.size);
    const variant = `${id}:${colorIndex}:${size}`;
    if (
      !Number.isInteger(id) ||
      !Number.isInteger(qty) ||
      qty < 1 ||
      qty > 10 ||
      !Number.isInteger(size) ||
      !SHOE_SIZES.has(size) ||
      !Number.isInteger(colorIndex) ||
      colorIndex < 0 ||
      colorIndex > 2 ||
      seen.has(variant)
    )
      throw new Error(
        "Um dos produtos, cores, tamanhos ou quantidades é inválido. Atualize a sacola e tente novamente.",
      );
    seen.add(variant);
    return { id, qty, colorIndex, size };
  });
  const ids = [...new Set(normalized.map((item) => item.id))];
  const { data, error } = await supabase
    .from("products")
    .select("id,name,category,price_cents,stock,image_url,active")
    .in("id", ids)
    .eq("active", true);
  if (error)
    throw new Error("Não foi possível validar o catálogo no Supabase.");
  const catalog = new Map((data || []).map((p) => [Number(p.id), p]));
  let variants = [];
  const { data: variantRows, error: variantError } = await supabase
    .from("product_variants")
    .select("product_id,color_index,size,stock,active")
    .in("product_id", ids);
  if (variantError) {
    const missingVariantsTable =
      variantError.code === "42P01" ||
      variantError.code === "PGRST205" ||
      /product_variants.*(does not exist|schema cache|could not find)/i.test(
        String(variantError.message || ""),
      );
    if (!missingVariantsTable)
      throw new Error("Não foi possível validar o estoque por tamanho e cor.");
  } else {
    variants = variantRows || [];
  }
  const managedProducts = new Set(
    variants.map((variant) => Number(variant.product_id)),
  );
  return normalized.map((line) => {
    const product = catalog.get(line.id);
    if (!product)
      throw new Error(
        "Um produto da sacola não está mais disponível. Atualize a página.",
      );
    const price = Number(product.price_cents);
    if (!Number.isSafeInteger(price) || price < 0)
      throw new Error(`Preço inválido cadastrado para ${product.name}.`);
    if (managedProducts.has(line.id)) {
      const variant = variants.find(
        (item) =>
          Number(item.product_id) === line.id &&
          Number(item.color_index) === line.colorIndex &&
          Number(item.size) === line.size &&
          item.active !== false,
      );
      if (!variant || Number(variant.stock) < line.qty)
        throw new Error(
          `A combinação de cor e tamanho de ${product.name} não possui estoque suficiente.`,
        );
    } else if (Number(product.stock) < line.qty) {
      throw new Error(
        `${product.name} não possui estoque suficiente para a quantidade solicitada.`,
      );
    }
    const image =
      PRODUCT_IMAGES[line.id]?.[line.colorIndex] || product.image_url || "";
    return {
      id: line.id,
      name: product.name,
      category: product.category || "",
      price,
      qty: line.qty,
      colorIndex: line.colorIndex,
      size: line.size,
      inventoryMode: managedProducts.has(line.id) ? "variant" : "product",
      image,
      lineTotal: price * line.qty,
    };
  });
}
const paymentTypes = {
  pix: ["credit_card", "debit_card", "ticket"],
  card: ["bank_transfer", "ticket"],
  boleto: ["credit_card", "debit_card", "bank_transfer"],
};
function verifyWebhook(signature, requestId, dataId) {
  if (!MP_WEBHOOK_SECRET || !signature || !requestId || !dataId) return false;
  const fields = Object.fromEntries(
    signature.split(",").map((part) =>
      part
        .trim()
        .split("=")
        .map((v) => v.trim()),
    ),
  );
  if (!fields.ts || !fields.v1 || !/^[a-f0-9]{64}$/i.test(fields.v1))
    return false;
  const manifest = `id:${String(dataId).toLowerCase()};request-id:${requestId};ts:${fields.ts};`;
  const expected = crypto
    .createHmac("sha256", MP_WEBHOOK_SECRET)
    .update(manifest)
    .digest("hex");
  return crypto.timingSafeEqual(
    Buffer.from(expected, "hex"),
    Buffer.from(fields.v1, "hex"),
  );
}
async function fetchMpOrder(mpOrderId) {
  const response = await fetch(
    `https://api.mercadopago.com/v1/orders/${encodeURIComponent(mpOrderId)}`,
    {
      headers: {
        Authorization: `Bearer ${MP_ACCESS_TOKEN}`,
        Accept: "application/json",
      },
    },
  );
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(
      payload.message || "Falha ao consultar o Mercado Pago.",
    );
    error.status = response.status;
    throw error;
  }
  return payload;
}
function normalizeStatus(order) {
  const payments = order?.transactions?.payments || [];
  if (
    order?.status === "processed" ||
    payments.some((p) => p.status === "approved")
  )
    return "approved";
  if (
    payments.some((p) =>
      ["rejected", "cancelled", "canceled"].includes(
        String(p.status).toLowerCase(),
      ),
    )
  )
    return "rejected";
  if (
    ["cancelled", "canceled", "expired"].includes(
      String(order?.status || "").toLowerCase(),
    )
  )
    return "cancelled";
  return "pending";
}
function getOrderProductQuantity(order) {
  const items = Array.isArray(order?.items)
    ? order.items
    : Array.isArray(order?.order_items)
      ? order.order_items
      : [];
  if (!items.length) return 1;
  const quantity = items.reduce((total, item) => {
    const raw =
      item?.qty ?? item?.quantity ?? item?.quantidade ?? item?.count ?? 1;
    const parsed = Number(raw);
    const units =
      Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 1;
    return total + units;
  }, 0);
  return Math.max(1, quantity);
}

async function upsertPassoClubPoints(userId, approvedOrders) {
  if (!userId || !Array.isArray(approvedOrders) || !approvedOrders.length)
    return;
  const entries = approvedOrders
    .filter((order) => order?.id)
    .map((order) => {
      const points = getOrderProductQuantity(order);
      return {
        user_id: userId,
        order_id: order.id,
        points,
        description: `Compra ${String(order.order_number || order.id)
          .slice(0, 8)
          .toUpperCase()} · ${points} ${points === 1 ? "produto" : "produtos"}`,
      };
    });
  if (!entries.length) return;
  const { error } = await supabase
    .from("loyalty_ledger")
    .upsert(entries, { onConflict: "order_id" });
  if (error) throw error;
}

async function getPassoClubPointsStartAt() {
  const { data, error } = await supabase
    .from("passo_club_config")
    .select("points_start_at")
    .eq("id", 1)
    .single();
  if (error) throw error;

  const startAt = Date.parse(data?.points_start_at || "");
  if (!Number.isFinite(startAt)) {
    throw new Error("Data inicial do PASSO CLUB inválida.");
  }
  return new Date(startAt).toISOString();
}

async function syncPassoClubPointsForCustomer(user) {
  const pointsStartAt = await getPassoClubPointsStartAt();

  const { data: deliveredOrders, error } = await supabase
    .from("orders")
    .select("id,order_number,items")
    .ilike("customer_email", user.email)
    .eq("status", "delivered")
    .not("delivered_at", "is", null)
    .gte("created_at", pointsStartAt);

  if (error) throw error;

  await upsertPassoClubPoints(user.id, deliveredOrders || []);
}

async function awardPassoClubPointForOrder(orderId) {
  const { data: order, error } = await supabase
    .from("orders")
    .select(
      "id,order_number,items,customer_email,created_at,status,delivered_at",
    )
    .eq("id", orderId)
    .maybeSingle();

  if (error) throw error;

  if (
    !order ||
    order.status !== "delivered" ||
    !order.delivered_at ||
    !order.customer_email
  ) {
    return;
  }

  // Compras anteriores ao marco de reinício nunca são recontabilizadas,
  // mesmo que um webhook antigo seja processado depois do zeramento.
  const pointsStartAt = await getPassoClubPointsStartAt();
  if (
    !order.created_at ||
    Date.parse(order.created_at) < Date.parse(pointsStartAt)
  ) {
    return;
  }

  const targetEmail = String(order.customer_email).trim().toLowerCase();
  let matched = null;
  for (let page = 1; page <= 100 && !matched; page += 1) {
    const { data: account, error: usersError } =
      await supabase.auth.admin.listUsers({ page, perPage: 1000 });
    if (usersError) throw usersError;
    const users = account?.users || [];
    matched =
      users.find(
        (user) =>
          String(user.email || "")
            .trim()
            .toLowerCase() === targetEmail,
      ) || null;
    if (users.length < 1000) break;
  }

  if (!matched) {
    console.warn(
      "PASSO CLUB: conta não encontrada para o e-mail do pedido",
      targetEmail,
    );
    return;
  }
  await upsertPassoClubPoints(matched.id, [order]);
}

async function updateRewardCouponForOrder(orderId, status) {
  if (status === "approved") {
    const { data: reservedCoupon, error: findError } = await supabase
      .from("customer_reward_coupons")
      .select("id")
      .eq("reserved_order_id", orderId)
      .is("used_at", null)
      .maybeSingle();

    if (findError) throw findError;

    if (!reservedCoupon) return;

    const { data: claimedCoupon, error: claimError } = await supabase
      .from("customer_reward_coupons")
      .update({
        used_at: now(),
        order_id: orderId,
        reserved_order_id: null,
        reserved_at: null,
      })
      .eq("id", reservedCoupon.id)
      .eq("reserved_order_id", orderId)
      .is("used_at", null)
      .select("id")
      .maybeSingle();

    if (claimError) throw claimError;
    if (!claimedCoupon) {
      throw new Error(
        "Não foi possível confirmar o consumo do cupom do pedido.",
      );
    }

    return;
  }

  if (["rejected", "cancelled"].includes(status)) {
    const { error } = await supabase
      .from("customer_reward_coupons")
      .update({
        reserved_order_id: null,
        reserved_at: null,
      })
      .eq("reserved_order_id", orderId)
      .is("used_at", null);

    if (error) throw error;
  }
}

async function updateOrderStatus(id, remote) {
  const status = normalizeStatus(remote);
  const status_detail = safeString(
    remote.status_detail ||
      remote.transactions?.payments?.[0]?.status_detail ||
      "",
    120,
  );

  const { data: current, error: currentError } = await supabase
    .from("orders")
    .select("tracking_simulation_started_at")
    .eq("id", id)
    .maybeSingle();

  if (currentError) throw currentError;

  const patch = {
    status,
    status_detail,
    payment_reference: String(remote.id || ""),
    updated_at: now(),
  };

  if (status === "approved" && !current?.tracking_simulation_started_at)
    patch.tracking_simulation_started_at = now();

  const { error } = await supabase.from("orders").update(patch).eq("id", id);
  if (error) throw error;

  await updateRewardCouponForOrder(id, status);

  return status;
}

async function releaseStock(orderId) {
  const { error } = await supabase.rpc("release_order_stock", {
    p_order_id: orderId,
  });
  if (error) throw error;
}
async function findOrder(id) {
  const { data, error } = await supabase
    .from("orders")
    .select(
      "id,order_number,status,status_detail,subtotal_cents,discount_cents,coupon_code,shipping_cents,total_cents,mp_order_id,checkout_url,created_at,processing_at,tracking_code,carrier_tracking_code,tracking_url,shipping_provider,shipping_service,shipping_status,shipping_label_url,shipping_cost_cents,shipping_eta_days,shipped_at,delivered_at,tracking_lat,tracking_lng,tracking_location,tracking_updated_at,tracking_simulation_enabled,tracking_simulation_started_at,assigned_driver_id,tracking_sharing_active,tracking_accuracy,tracking_heading,tracking_speed",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}
async function resolveOrderIdentifier(identifier) {
  const value = String(identifier || "").trim();
  if (isUuid(value)) return value;
  if (!/^[a-f0-9]{8}$/i.test(value)) return null;

  // Primeiro procura o código público salvo no próprio pedido. Isso evita
  // depender exclusivamente da RPC de código curto, que pode não existir
  // ou estar desatualizada em bancos migrados anteriormente.
  const normalized = value.toUpperCase();
  const direct = await supabase
    .from("orders")
    .select("id")
    .ilike("tracking_code", normalized)
    .limit(2);
  if (!direct.error && Array.isArray(direct.data)) {
    const matches = direct.data.filter((row) => isUuid(row?.id));
    if (matches.length === 1) return matches[0].id;
    if (matches.length > 1) {
      console.error("Ambiguous PASSO tracking code:", normalized);
      return null;
    }
  } else if (
    direct.error &&
    !["42703", "PGRST204"].includes(direct.error.code)
  ) {
    throw direct.error;
  }

  // Compatibilidade com códigos derivados dos oito primeiros caracteres do UUID.
  const { data, error } = await supabase.rpc("lookup_order_id_by_short_code", {
    p_code: normalized,
  });
  if (error) throw error;
  return typeof data === "string" && isUuid(data) ? data : null;
}
async function customerFromRequest(req, res) {
  // Aceita somente um token Bearer JWT bem formado. Também normaliza clientes
  // antigos que enviaram o prefixo "Bearer" duplicado, sem registrar o token.
  let authorization = String(req.get("authorization") || "").trim();
  authorization = authorization.replace(/^(?:Bearer\s+)+/i, "").trim();
  const token = authorization;
  const jwtParts = token.split(".");
  const validJwtShape =
    jwtParts.length === 3 &&
    jwtParts.every((part) => /^[A-Za-z0-9_-]+$/.test(part));
  if (!token || !supabase) {
    res.status(401).json({ error: "Faça login para acessar sua conta." });
    return null;
  }
  if (!validJwtShape) {
    res.status(401).json({
      error:
        "Sua sessão do entregador está inválida. Entre novamente no portal.",
      code: "INVALID_SESSION_TOKEN",
    });
    return null;
  }
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user?.email) {
    console.error("[AUTH ADMIN] getUser falhou:", {
      message: error?.message,
      status: error?.status,
      code: error?.code,
    });
    res.status(401).json({
      error: "Sessão inválida. Entre novamente.",
      debug: error?.message || "Usuário não encontrado",
    });
    return null;
  }
  const metadata = data.user.user_metadata || {};
  const displayName = safeString(
    metadata.full_name || metadata.name || "Cliente",
    120,
  );
  return {
    id: data.user.id,
    email: String(data.user.email).toLowerCase(),
    displayName,
  };
}
async function driverFromRequest(req, res) {
  const user = await customerFromRequest(req, res);
  if (!user) return null;
  const { data, error } = await supabase
    .from("delivery_drivers")
    .select("user_id,display_name,email,phone,active")
    .eq("user_id", user.id)
    .eq("active", true)
    .maybeSingle();
  if (error) {
    console.error("Driver profile lookup:", error.message);
    res.status(503).json({
      error:
        "Não foi possível validar o perfil de entregador. Verifique a migração PASSO LABS.",
    });
    return null;
  }
  if (!data) {
    res.status(403).json({
      error:
        "Esta conta não possui acesso de entregador ativo. Peça à loja para liberar seu cadastro.",
    });
    return null;
  }
  return { ...user, driver: data };
}
async function customerAccountFromRequest(req, res) {
  const user = await customerFromRequest(req, res);
  if (!user) return null;
  const [
    { data: driver, error: driverError },
    { data: admin, error: adminError },
  ] = await Promise.all([
    supabase
      .from("delivery_drivers")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);
  if (driverError || adminError) {
    res
      .status(503)
      .json({ error: "Não foi possível validar o perfil desta conta." });
    return null;
  }
  if (driver) {
    res.status(403).json({
      error: "O acesso de entregador é exclusivo do portal de entregas.",
    });
    return null;
  }
  return user;
}
async function adminFromRequest(req, res) {
  const user = await customerFromRequest(req, res);
  if (!user) return null;
  const { data, error } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error || !data) {
    res
      .status(403)
      .json({ error: "Acesso restrito ao administrador da loja." });
    return null;
  }
  return user;
}
async function driverOrderForUser(orderId, driverId) {
  if (!isUuid(orderId)) return null;
  const { data, error } = await supabase
    .from("orders")
    .select(
      "id,status,delivered_at,assigned_driver_id,tracking_code,tracking_sharing_active",
    )
    .eq("id", orderId)
    .eq("assigned_driver_id", driverId)
    .maybeSingle();
  if (error) throw error;
  return data;
}
const shippingProviderStatus = getShippingProviderStatus();
app.get("/api/admin/logistics", async (req, res) => {
  if (!(await adminFromRequest(req, res))) return;
  try {
    const { data, error } = await supabase
      .from("orders")
      .select(
        "id,order_number,status,created_at,updated_at,customer,customer_name,customer_email,total_cents,shipping_cents,tracking_code,carrier_tracking_code,tracking_url,shipping_provider,shipping_service,shipping_status,shipping_label_url,shipping_cost_cents,shipping_eta_days,shipped_at,delivered_at,assigned_driver_id,tracking_sharing_active",
      )
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(250);
    if (error) throw error;
    const ids = (data || []).map((o) => o.id);
    let events = [];
    if (ids.length) {
      const result = await supabase
        .from("passo_delivery_events")
        .select(
          "id,order_id,event,status,description,location,occurred_at,source",
        )
        .in("order_id", ids)
        .order("occurred_at", { ascending: false })
        .limit(1000);
      if (result.error && result.error.code !== "42P01") throw result.error;
      events = result.data || [];
    }
    res.set("Cache-Control", "no-store").json({
      orders: data || [],
      events,
      providers: shippingProviderStatus,
    });
  } catch (error) {
    console.error("PASSO DELIVERY list:", error.message);
    res.status(503).json({
      error:
        "Não foi possível carregar a central logística. Execute a migração supabase/passo-delivery.sql.",
    });
  }
});
app.patch("/api/admin/logistics/:orderId", async (req, res) => {
  if (!(await adminFromRequest(req, res))) return;
  if (!isUuid(req.params.orderId))
    return res.status(400).json({ error: "Pedido inválido." });
  const body = req.body || {};
  const allowedProviders = new Set(["own", "manual", "correios"]);
  const allowedStatuses = new Set([
    "pending",
    "label_created",
    "posted",
    "in_transit",
    "out_for_delivery",
    "delivered",
    "exception",
    "returned",
  ]);
  const provider = safeString(body.shipping_provider, 20);
  const service = safeString(body.shipping_service, 40);
  const carrierTrackingCode = safeString(
    body.carrier_tracking_code,
    80,
  ).toUpperCase();
  const trackingUrl = safeString(body.tracking_url, 500);
  const labelUrl = safeString(body.shipping_label_url, 500);
  const shippingStatus = safeString(body.shipping_status, 30);
  const description = safeString(body.description, 240);
  const location = safeString(body.location, 160);
  if (!allowedProviders.has(provider))
    return res
      .status(400)
      .json({ error: "Selecione uma modalidade logística válida." });
  if (shippingStatus && !allowedStatuses.has(shippingStatus))
    return res.status(400).json({ error: "Status logístico inválido." });
  if (trackingUrl && !/^https:\/\//i.test(trackingUrl))
    return res
      .status(400)
      .json({ error: "O link de rastreamento deve usar HTTPS." });
  if (labelUrl && !/^https:\/\//i.test(labelUrl))
    return res
      .status(400)
      .json({ error: "O link da etiqueta deve usar HTTPS." });
  try {
    assertShippingProviderAvailable(provider);
  } catch (error) {
    return res.status(409).json({ error: error.message });
  }
  try {
    const patch = {
      shipping_provider: provider,
      shipping_service: service || null,
      carrier_tracking_code: carrierTrackingCode || null,
      tracking_url: trackingUrl || null,
      shipping_label_url: labelUrl || null,
      shipping_status: shippingStatus || null,
      updated_at: now(),
    };
    if (
      shippingStatus === "posted" ||
      shippingStatus === "in_transit" ||
      shippingStatus === "out_for_delivery"
    ) {
      patch.shipped_at = now();
      patch.status = "shipped";
    }
    if (shippingStatus === "delivered") {
      patch.delivered_at = now();
      patch.status = "delivered";
    }
    const { data, error } = await supabase
      .from("orders")
      .update(patch)
      .eq("id", req.params.orderId)
      .select(
        "id,tracking_code,carrier_tracking_code,tracking_url,shipping_provider,shipping_service,shipping_status,shipped_at,delivered_at",
      )
      .single();
    if (error) throw error;
    if (shippingStatus || description) {
      const event = {
        order_id: req.params.orderId,
        event: shippingStatus || "note",
        status: shippingStatus || null,
        description:
          description || "Informação logística atualizada pela loja.",
        location: location || null,
        source: "manual",
        occurred_at: now(),
      };
      const inserted = await supabase
        .from("passo_delivery_events")
        .insert(event);
      if (inserted.error) throw inserted.error;
    }
    res.json({ ok: true, order: data });
  } catch (error) {
    console.error("PASSO DELIVERY update:", error.message);
    res.status(503).json({
      error:
        "Não foi possível atualizar a entrega. Confira se a migração PASSO DELIVERY foi executada.",
    });
  }
});
app.get("/api/order-status/:id/events", async (req, res) => {
  res.set("Cache-Control", "no-store");
  if (!supabase)
    return res.status(503).json({ error: "Banco de dados não configurado." });
  try {
    const orderId = await resolveOrderIdentifier(String(req.params.id || ""));
    if (!orderId)
      return res.status(404).json({ error: "Pedido não encontrado." });
    const [{ data, error }, order] = await Promise.all([
      supabase
        .from("passo_delivery_events")
        .select("event,status,description,location,occurred_at,source")
        .eq("order_id", orderId)
        .order("occurred_at", { ascending: true })
        .limit(100),
      findOrder(orderId),
    ]);
    if (error && error.code !== "42P01") throw error;
    const events = data || [];
    // Garante a linha do tempo básica mesmo em pedidos anteriores à implantação
    // do histórico de eventos ou quando uma transição ainda não foi registrada.
    const baseline = [
      {
        status: "created",
        description: "Pedido confirmado.",
        occurred_at: order?.created_at,
      },
      {
        status: "processing",
        description: "Pedido em preparação.",
        occurred_at: order?.processing_at,
      },
      {
        status: "shipped",
        description: "Pedido saiu para entrega.",
        occurred_at: order?.shipped_at,
      },
      {
        status: "delivered",
        description: "Pedido entregue.",
        occurred_at: order?.delivered_at,
      },
    ].filter(
      (event) =>
        event.occurred_at &&
        !events.some((saved) => saved.status === event.status),
    );
    res.json({
      events: [...events, ...baseline].sort(
        (a, b) => new Date(a.occurred_at) - new Date(b.occurred_at),
      ),
    });
  } catch (error) {
    console.error("PASSO DELIVERY events:", error.message);
    res.status(503).json({
      error:
        "Histórico logístico indisponível. Execute a migração PASSO DELIVERY.",
    });
  }
});
app.get("/api/admin/drivers", async (req, res) => {
  if (!(await adminFromRequest(req, res))) return;
  const { data, error } = await supabase
    .from("delivery_drivers")
    .select("user_id,display_name,email,phone,active,created_at")
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Admin drivers list:", error.message);
    return res
      .status(500)
      .json({ error: "Não foi possível carregar os entregadores." });
  }
  res.set("Cache-Control", "no-store").json({ drivers: data || [] });
});
app.post("/api/admin/drivers", async (req, res) => {
  if (!(await adminFromRequest(req, res))) return;
  const email = safeString(req.body?.email, 180).toLowerCase();
  const password =
    typeof req.body?.password === "string" ? req.body.password : "";
  const displayName = safeString(req.body?.displayName, 120);
  const phone = String(req.body?.phone || "")
    .replace(/\D/g, "")
    .slice(0, 11);
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    password.length < 8 ||
    displayName.length < 2
  ) {
    return res.status(400).json({
      error: "Informe nome, e-mail válido e senha com pelo menos 8 caracteres.",
    });
  }
  try {
    const { data: created, error: createError } =
      await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: displayName, role: "delivery_driver" },
      });
    if (createError) throw createError;
    const { data, error } = await supabase
      .from("delivery_drivers")
      .insert({
        user_id: created.user.id,
        display_name: displayName,
        email,
        phone,
        active: true,
      })
      .select("user_id,display_name,email,phone,active,created_at")
      .single();
    if (error) {
      await supabase.auth.admin.deleteUser(created.user.id).catch(() => {});
      throw error;
    }
    return res.status(201).json({ driver: data });
  } catch (error) {
    console.error("Create delivery driver:", {
      message: error.message,
      code: error.code,
    });
    const duplicate = /already|registered|exists/i.test(error.message || "");
    return res.status(duplicate ? 409 : 500).json({
      error: duplicate
        ? "Este e-mail já possui uma conta no Supabase."
        : "Não foi possível criar o acesso do entregador. Verifique os logs da Vercel.",
    });
  }
});
app.patch("/api/admin/drivers/:id", async (req, res) => {
  if (!(await adminFromRequest(req, res))) return;
  if (!isUuid(req.params.id))
    return res
      .status(400)
      .json({ error: "Identificador de entregador inválido." });
  const active = Boolean(req.body?.active);
  const { error } = await supabase
    .from("delivery_drivers")
    .update({ active })
    .eq("user_id", req.params.id);
  if (error) {
    console.error("Update driver:", error.message);
    return res
      .status(500)
      .json({ error: "Não foi possível atualizar o entregador." });
  }
  res.json({ success: true, active });
});
app.delete("/api/admin/drivers/:id", async (req, res) => {
  if (!(await adminFromRequest(req, res))) return;
  const driverId = req.params.id;
  if (!isUuid(driverId))
    return res
      .status(400)
      .json({ error: "Identificador de entregador inválido." });
  const { data: driver, error: lookupError } = await supabase
    .from("delivery_drivers")
    .select("user_id")
    .eq("user_id", driverId)
    .maybeSingle();
  if (lookupError) {
    console.error("Lookup driver for deletion:", lookupError.message);
    return res
      .status(500)
      .json({ error: "Não foi possível localizar o entregador." });
  }
  if (!driver)
    return res.status(404).json({ error: "Entregador não encontrado." });
  const { error } = await supabase.auth.admin.deleteUser(driverId);
  if (error) {
    console.error("Delete delivery driver:", {
      message: error.message,
      code: error.code,
    });
    return res.status(500).json({
      error:
        "Não foi possível excluir o entregador. Verifique os vínculos e tente novamente.",
    });
  }
  return res.json({ success: true });
});

app.get("/api/driver/orders", async (req, res) => {
  const user = await driverFromRequest(req, res);
  if (!user) return;

  const columns =
    "id,order_number,status,delivered_at,customer,items,total_cents,tracking_code,shipped_at,tracking_lat,tracking_lng,tracking_updated_at,tracking_sharing_active,tracking_accuracy";

  const [pendingResult, historyResult] = await Promise.all([
    supabase
      .from("orders")
      .select(columns)
      .eq("assigned_driver_id", user.id)
      .eq("status", "shipped")
      .order("shipped_at", { ascending: false })
      .limit(100),

    supabase
      .from("orders")
      .select(columns)
      .eq("assigned_driver_id", user.id)
      .eq("status", "delivered")
      .not("delivered_at", "is", null)
      .order("delivered_at", { ascending: false })
      .limit(30),
  ]);

  if (pendingResult.error || historyResult.error) {
    console.error(
      "Driver orders:",
      pendingResult.error?.message || historyResult.error?.message,
    );

    return res.status(500).json({
      error: "Não foi possível carregar suas entregas.",
    });
  }

  const data = [...(pendingResult.data || []), ...(historyResult.data || [])];

  const formatBrazilianPhone = (value) => {
    let digits = String(value || "").replace(/\D/g, "");

    if (
      (digits.length === 12 || digits.length === 13) &&
      digits.startsWith("55")
    ) {
      digits = digits.slice(2);
    }

    if (digits.length === 11) {
      return digits.replace(/^(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3");
    }

    if (digits.length === 10) {
      return digits.replace(/^(\d{2})(\d{4})(\d{4})$/, "($1) $2-$3");
    }

    return value || "";
  };

  const orders = data.map((o) => ({
    id: o.id,
    code:
      o.tracking_code ||
      String(o.id).replace(/-/g, "").slice(0, 8).toUpperCase(),
    status: o.status,
    deliveredAt: o.delivered_at,
    customerName: o.customer?.name || "Cliente",
    city: o.customer?.city || "",
    state: o.customer?.state || "",
    phone: formatBrazilianPhone(o.customer?.phone || ""),
    deliveryAddress: {
      address: o.customer?.address || "",
      number: o.customer?.number || "",
      complement: o.customer?.complement || "",
      neighborhood: o.customer?.neighborhood || "",
      cep: o.customer?.cep || "",
      city: o.customer?.city || "",
      state: o.customer?.state || "",
    },
    itemCount: Array.isArray(o.items)
      ? o.items.reduce((n, item) => n + Number(item.qty || 1), 0)
      : 0,
    shippedAt: o.shipped_at,
    trackingSharingActive: Boolean(o.tracking_sharing_active),
    trackingUpdatedAt: o.tracking_updated_at,
    hasLocation: o.tracking_lat != null && o.tracking_lng != null,
  }));

  res.set("Cache-Control", "no-store").json({
    driver: user.driver,
    orders,
  });
});
app.post("/api/driver/location", async (req, res) => {
  const user = await driverFromRequest(req, res);
  if (!user) return;
  const { orderId } = req.body || {};
  const lat = Number(req.body?.lat),
    lng = Number(req.body?.lng);
  const accuracy = Number(req.body?.accuracy),
    heading = req.body?.heading == null ? null : Number(req.body.heading);
  const speed = req.body?.speed == null ? null : Number(req.body.speed);
  if (
    !isUuid(orderId) ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  )
    return res
      .status(400)
      .json({ error: "Localização inválida. Tente atualizar o GPS." });
  try {
    const order = await driverOrderForUser(orderId, user.id);
    if (!order || order.status !== "shipped")
      return res.status(403).json({
        error: "Este pedido não está atribuído a você ou não está em rota.",
      });
    const payload = {
      tracking_lat: lat,
      tracking_lng: lng,
      tracking_location: "GPS do entregador",
      tracking_updated_at: now(),
      tracking_sharing_active: true,
      tracking_accuracy: Number.isFinite(accuracy)
        ? Math.max(0, Math.min(accuracy, 10000))
        : null,
      tracking_heading: Number.isFinite(heading) ? heading : null,
      tracking_speed: Number.isFinite(speed) ? Math.max(0, speed) : null,
      tracking_simulation_enabled: false,
      updated_at: now(),
    };
    const { error } = await supabase
      .from("orders")
      .update(payload)
      .eq("id", orderId)
      .eq("assigned_driver_id", user.id);
    if (error) throw error;
    res
      .set("Cache-Control", "no-store")
      .json({ success: true, updatedAt: payload.tracking_updated_at });
  } catch (error) {
    console.error("Driver GPS update:", error.message);
    res.status(500).json({
      error:
        "Não foi possível enviar a localização. Verifique a conexão e tente novamente.",
    });
  }
});
app.post("/api/driver/location/stop", async (req, res) => {
  const user = await driverFromRequest(req, res);
  if (!user) return;
  const orderId = String(req.body?.orderId || "");
  try {
    const order = await driverOrderForUser(orderId, user.id);
    if (!order)
      return res
        .status(403)
        .json({ error: "Pedido não atribuído a esta conta." });
    const { error } = await supabase
      .from("orders")
      .update({ tracking_sharing_active: false, updated_at: now() })
      .eq("id", orderId)
      .eq("assigned_driver_id", user.id);
    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    console.error("Stop driver GPS:", error.message);
    res
      .status(500)
      .json({ error: "Não foi possível pausar o compartilhamento." });
  }
});

app.post("/api/driver/complete", async (req, res) => {
  const user = await driverFromRequest(req, res);
  if (!user) return;

  const orderId = String(req.body?.orderId || "");

  if (!isUuid(orderId)) {
    return res.status(400).json({
      error: "Identificador do pedido inválido.",
    });
  }

  try {
    const order = await driverOrderForUser(orderId, user.id);

    if (!order) {
      return res.status(403).json({
        error: "Pedido não atribuído a esta conta.",
      });
    }

    // Se já estiver entregue, retorna a confirmação sem atualizar novamente.
    if (order.status === "delivered" && order.delivered_at) {
      await awardPassoClubPointForOrder(orderId);
      return res.json({
        success: true,
        alreadyDelivered: true,
        deliveredAt: order.delivered_at,
        order: {
          id: orderId,
          status: "delivered",
          delivered_at: order.delivered_at,
        },
      });
    }

    if (order.status !== "shipped" && order.status !== "delivered") {
      return res.status(409).json({
        error:
          "Este pedido ainda não está liberado para finalização da entrega.",
      });
    }

    const deliveredAt = now();

    const { data: updatedOrder, error } = await supabase
      .from("orders")
      .update({
        status: "delivered",
        delivered_at: deliveredAt,
        tracking_sharing_active: false,
        updated_at: deliveredAt,
      })
      .eq("id", orderId)
      .eq("assigned_driver_id", user.id)
      .in("status", ["shipped", "delivered"])
      .select("id,status,delivered_at,tracking_sharing_active")
      .maybeSingle();

    if (error) throw error;

    if (!updatedOrder) {
      const latest = await driverOrderForUser(orderId, user.id);

      if (latest?.status === "delivered" && latest?.delivered_at) {
        await awardPassoClubPointForOrder(orderId);
        return res.json({
          success: true,
          alreadyDelivered: true,
          deliveredAt: latest.delivered_at,
          order: {
            id: orderId,
            status: "delivered",
            delivered_at: latest.delivered_at,
          },
        });
      }

      return res.status(409).json({
        error:
          "Não foi possível confirmar a entrega. Atualize a lista e tente novamente.",
      });
    }

    // Registra o evento no histórico logístico.
    const eventResult = await supabase.from("passo_delivery_events").insert({
      order_id: orderId,
      event: "delivered",
      status: "delivered",
      description: "Entrega concluída pelo entregador PASSO LABS.",
      source: "own",
      occurred_at: deliveredAt,
    });

    if (eventResult.error) {
      console.warn("PASSO DELIVERY event (driver):", eventResult.error.message);
    }

    // Credita os pontos PASSO CLUB após confirmar a entrega.
    await awardPassoClubPointForOrder(orderId);

    return res.set("Cache-Control", "no-store").json({
      success: true,
      alreadyDelivered: false,
      deliveredAt: updatedOrder.delivered_at,
      order: updatedOrder,
    });
  } catch (error) {
    console.error("Driver complete delivery:", {
      message: error.message,
      code: error.code,
    });

    return res.status(500).json({
      error: "Não foi possível concluir a entrega. Tente novamente.",
    });
  }
});
app.post("/api/chatbot", async (req, res) => {
  try {
    const { message, messages = [] } = req.body || {};
    const history = Array.isArray(messages) ? messages.slice(-10) : [];
    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.length > 2000
    ) {
      return res.status(400).json({ error: "Mensagem inválida." });
    }
    if (!process.env.GEMINI_API_KEY) {
      return res
        .status(503)
        .json({ error: "Assistente temporariamente indisponível." });
    }
    const prompt = `
Você é o assistente virtual oficial da PASSO LABS.
Sua função é atender clientes da loja de tênis.
Responda sempre em português brasileiro, com educação, clareza e objetividade.
Ajude com produtos e modelos de tênis, numeração e tamanhos, entregas e frete, pagamentos, trocas e devoluções, rastreamento de pedidos, cadastro e conta do cliente.
Não invente preços, estoque, prazos ou políticas. Quando não souber, oriente o cliente a entrar em contato com o atendimento da loja.
Histórico da conversa:
${JSON.stringify(history)}
Mensagem do cliente:
${message.trim()}
`;
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.5, maxOutputTokens: 700 },
        }),
      },
    );
    const data = await response.json();
    if (!response.ok) {
      console.error("Gemini API:", data);
      return res
        .status(502)
        .json({ error: "Não foi possível gerar uma resposta." });
    }
    const answer = data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("")
      .trim();
    if (!answer)
      return res
        .status(502)
        .json({ error: "O assistente não conseguiu responder." });
    return res.status(200).json({ answer });
  } catch (error) {
    console.error("Chatbot:", error);
    return res.status(500).json({ error: "Erro interno no atendimento." });
  }
});
app.get("/api/public-config", (_req, res) => {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY)
    return res.status(503).json({
      error:
        "Configure SUPABASE_URL e SUPABASE_ANON_KEY no ambiente do servidor para ativar a conta do cliente.",
    });
  res
    .set("Cache-Control", "public, max-age=300")
    .json({ supabaseUrl: SUPABASE_URL, supabaseAnonKey: SUPABASE_ANON_KEY });
});

app.get("/api/customer/me", async (req, res) => {
  const user = await customerAccountFromRequest(req, res);

  if (!user) return;

  try {
    // Recupera pontos de pedidos entregues elegíveis,
    // mesmo quando o crédito inicial falhou ou a conta foi criada depois.
    await syncPassoClubPointsForCustomer(user);

    const [orders, addresses, favorites, loyalty, rewards, rewardCoupons] =
      await Promise.all([
        supabase
          .from("orders")
          .select(
            "id,order_number,status,status_detail,items,total_cents,created_at,tracking_code,tracking_url,shipped_at,delivered_at",
          )
          .ilike("customer_email", user.email)
          .is("deleted_at", null)
          .order("created_at", { ascending: false })
          .limit(50),

        supabase
          .from("customer_addresses")
          .select(
            "id,label,recipient,cep,state,city,neighborhood,address,number,complement,is_default",
          )
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),

        supabase
          .from("customer_favorites")
          .select("product_id")
          .eq("user_id", user.id),

        supabase
          .from("loyalty_ledger")
          .select("id,points,description,created_at,order_id")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),

        supabase
          .from("passo_rewards")
          .select("id,title,description,points_cost,coupon_type,coupon_value")
          .eq("active", true)
          .order("points_cost", { ascending: true }),

        supabase
          .from("customer_reward_coupons")
          .select(
            "id,code,coupon_type,coupon_value,expires_at,used_at,created_at,passo_rewards(title)",
          )
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
      ]);

    for (const result of [
      orders,
      addresses,
      favorites,
      loyalty,
      rewards,
      rewardCoupons,
    ]) {
      if (result.error) throw result.error;
    }

    const pointsHistory = loyalty.data || [];
    const pointsBalance = pointsHistory.reduce(
      (total, entry) => total + Number(entry.points || 0),
      0,
    );

    return res.json({
      email: user.email,
      orders: orders.data || [],
      addresses: addresses.data || [],
      favorites: (favorites.data || []).map((item) => item.product_id),
      loyalty: {
        points: pointsBalance,
        history: pointsHistory,
      },
      rewards: rewards.data || [],
      rewardCoupons: rewardCoupons.data || [],
    });
  } catch (error) {
    console.error("Customer account:", error);

    return res.status(500).json({
      error: "Não foi possível carregar sua conta.",
    });
  }
});

app.delete("/api/customer/orders/history", async (req, res) => {
  const user = await customerAccountFromRequest(req, res);
  if (!user) return;

  try {
    // Oculta apenas os pedidos desta conta; preserva os registros para auditoria,
    // operação administrativa, pagamentos e histórico de pontos.
    const { data: deletedOrders, error } = await supabase
      .from("orders")
      .update({ deleted_at: new Date().toISOString() })
      .ilike("customer_email", user.email)
      .is("deleted_at", null)
      .select("id");

    if (error) throw error;

    const { data: remainingOrders, error: verifyError } = await supabase
      .from("orders")
      .select("id")
      .ilike("customer_email", user.email)
      .is("deleted_at", null)
      .limit(1);

    if (verifyError) throw verifyError;
    if (remainingOrders?.length) {
      throw new Error("O banco não confirmou a limpeza completa do histórico.");
    }

    return res.json({
      ok: true,
      deletedCount: deletedOrders?.length || 0,
      remainingCount: 0,
    });
  } catch (error) {
    console.error("Clear customer orders history:", error.message);
    return res.status(500).json({
      error: "Não foi possível limpar o histórico de pedidos. Tente novamente.",
    });
  }
});

app.delete("/api/customer/loyalty/history", async (req, res) => {
  const user = await customerAccountFromRequest(req, res);
  if (!user) return;
  try {
    const { data, error } = await supabase.rpc(
      "clear_customer_points_history",
      {
        p_user_id: user.id,
      },
    );
    if (error) throw error;
    if (!data?.ok || !Number.isInteger(data.remaining_count)) {
      throw new Error("O banco não confirmou a limpeza do extrato.");
    }
    return res.json({
      ok: true,
      deletedCount: data.deleted_count,
      remainingCount: data.remaining_count,
      balance: data.balance,
    });
  } catch (error) {
    console.error("Clear customer points history:", error.message);
    return res.status(500).json({
      error:
        "Não foi possível limpar o extrato de pontos. Verifique se a migração do PASSO CLUB foi aplicada.",
    });
  }
});
app.delete("/api/customer/rewards/history", async (req, res) => {
  const user = await customerAccountFromRequest(req, res);
  if (!user) return;
  try {
    const { data, error } = await supabase.rpc(
      "clear_customer_rewards_history",
      {
        p_user_id: user.id,
      },
    );
    if (error) throw error;
    if (
      !data?.ok ||
      !Number.isInteger(data.deleted_coupons) ||
      !Number.isInteger(data.deleted_points_entries) ||
      !Number.isInteger(data.remaining_points_history)
    ) {
      throw new Error("O banco não confirmou a limpeza completa do histórico.");
    }
    return res.json({
      ok: true,
      deletedCoupons: data.deleted_coupons,
      deletedPointsEntries: data.deleted_points_entries,
      remainingPointsHistory: data.remaining_points_history,
      balance: data.balance,
    });
  } catch (error) {
    console.error("Clear customer rewards history:", error.message);
    return res.status(500).json({
      error:
        "Não foi possível limpar todo o histórico. Verifique se a migração do PASSO CLUB foi aplicada.",
    });
  }
});
app.delete("/api/customer/rewards/coupons/history", async (req, res) => {
  const user = await customerAccountFromRequest(req, res);
  if (!user) return;
  try {
    const { data: deletedCoupons, error } = await supabase
      .from("customer_reward_coupons")
      .delete()
      .eq("user_id", user.id)
      .select("id");
    if (error) throw error;
    const { data: remainingCoupons, error: verifyError } = await supabase
      .from("customer_reward_coupons")
      .select("id")
      .eq("user_id", user.id)
      .limit(1);
    if (verifyError) throw verifyError;
    if (remainingCoupons?.length) {
      throw new Error(
        "O banco não confirmou a exclusão completa do histórico.",
      );
    }
    return res.json({
      ok: true,
      deletedCount: deletedCoupons?.length || 0,
      remainingCount: 0,
    });
  } catch (error) {
    console.error("Clear customer coupon history:", error.message);
    return res
      .status(500)
      .json({ error: "Não foi possível limpar o histórico de cupons." });
  }
});
app.post("/api/customer/rewards/:id/redeem", async (req, res) => {
  const user = await customerAccountFromRequest(req, res);
  if (!user) return;
  const rewardId = safeString(req.params.id, 80);
  if (!rewardId) return res.status(400).json({ error: "Vantagem inválida." });
  try {
    const { data, error } = await supabase.rpc("redeem_passo_reward", {
      p_user_id: user.id,
      p_reward_id: rewardId,
    });
    if (error) {
      if (/saldo insuficiente/i.test(error.message || ""))
        return res.status(400).json({
          error: "Você ainda não tem vantagens suficientes para este resgate.",
        });
      if (/vantagem indisponível/i.test(error.message || ""))
        return res
          .status(404)
          .json({ error: "Esta vantagem não está mais disponível." });
      throw error;
    }
    return res.status(201).json(data);
  } catch (error) {
    console.error("Reward redemption:", error.message);
    return res.status(500).json({
      error: "Não foi possível resgatar esta vantagem. Tente novamente.",
    });
  }
});
app.post("/api/customer/addresses", async (req, res) => {
  const user = await customerAccountFromRequest(req, res);
  if (!user) return;
  const a = req.body || {};
  const required = [
    "recipient",
    "cep",
    "state",
    "city",
    "neighborhood",
    "address",
    "number",
  ];
  if (required.some((k) => !safeString(a[k], 160)))
    return res
      .status(400)
      .json({ error: "Preencha os campos obrigatórios do endereço." });
  try {
    const payload = {
      user_id: user.id,
      label: safeString(a.label, 40) || "Casa",
      recipient: safeString(a.recipient, 120),
      cep: safeString(a.cep, 9),
      state: safeString(a.state, 2).toUpperCase(),
      city: safeString(a.city, 100),
      neighborhood: safeString(a.neighborhood, 100),
      address: safeString(a.address, 160),
      number: safeString(a.number, 30),
      complement: safeString(a.complement, 100),
      is_default: Boolean(a.is_default),
    };
    if (payload.is_default)
      await supabase
        .from("customer_addresses")
        .update({ is_default: false })
        .eq("user_id", user.id);
    const { data, error } = await supabase
      .from("customer_addresses")
      .insert(payload)
      .select()
      .single();
    if (error) throw error;
    res.status(201).json(data);
  } catch (error) {
    console.error("Customer address:", error.message);
    res.status(500).json({ error: "Não foi possível salvar o endereço." });
  }
});
async function deleteCustomerAddress(req, res) {
  const user = await customerAccountFromRequest(req, res);
  if (!user) return;
  const addressId = String(req.body?.id || req.params?.addressId || "");
  if (!/^[0-9a-f-]{36}$/i.test(addressId))
    return res.status(400).json({ error: "Endereço inválido." });
  try {
    const { data, error } = await supabase
      .from("customer_addresses")
      .delete()
      .eq("id", addressId)
      .eq("user_id", user.id)
      .select("id");
    if (error) throw error;
    if (!data?.length)
      return res.status(404).json({
        error: "Endereço não encontrado ou não pertence à sua conta.",
      });
    res.json({ ok: true });
  } catch (error) {
    console.error("Delete customer address:", error.message);
    res.status(500).json({ error: "Não foi possível excluir o endereço." });
  }
}
app.delete("/api/customer/addresses", deleteCustomerAddress);
app.delete("/api/customer/addresses/:addressId", deleteCustomerAddress);
app.post("/api/customer/favorites", async (req, res) => {
  const user = await customerAccountFromRequest(req, res);
  if (!user) return;
  const productId = Number(req.body?.productId);
  if (!Number.isInteger(productId) || productId < 1)
    return res.status(400).json({ error: "Produto inválido." });
  const { error } = await supabase
    .from("customer_favorites")
    .upsert(
      { user_id: user.id, product_id: productId },
      { onConflict: "user_id,product_id" },
    );
  if (error)
    return res
      .status(500)
      .json({ error: "Não foi possível salvar o favorito." });
  res.json({ ok: true });
});
app.delete("/api/customer/favorites", async (req, res) => {
  const user = await customerAccountFromRequest(req, res);
  if (!user) return;
  const { data, error } = await supabase
    .from("customer_favorites")
    .delete()
    .eq("user_id", user.id)
    .select("product_id");
  if (error)
    return res
      .status(500)
      .json({ error: "Não foi possível limpar os favoritos." });
  res.json({ ok: true, deletedCount: data?.length || 0 });
});
app.delete("/api/customer/favorites/:productId", async (req, res) => {
  const user = await customerAccountFromRequest(req, res);
  if (!user) return;
  const productId = Number(req.params.productId);
  const { error } = await supabase
    .from("customer_favorites")
    .delete()
    .eq("user_id", user.id)
    .eq("product_id", productId);
  if (error)
    return res
      .status(500)
      .json({ error: "Não foi possível remover o favorito." });
  res.json({ ok: true });
});
function publicReviewName(value) {
  const parts = safeString(value, 120).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "Cliente";
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1].charAt(0).toUpperCase()}.`;
}
function isMissingReviewsTable(error) {
  const code = String(error?.code || "");
  const message = String(error?.message || "").toLowerCase();
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    (message.includes("product_reviews") &&
      (message.includes("does not exist") ||
        message.includes("schema cache") ||
        message.includes("could not find the table")))
  );
}
function reviewsSchemaUnavailable(res) {
  return res.status(503).json({
    code: "REVIEWS_SCHEMA_NOT_READY",
    error:
      "O recurso de avaliações ainda não foi configurado no banco. Execute supabase/product-reviews.sql no SQL Editor do Supabase.",
  });
}
app.get("/api/products/:productId/reviews", async (req, res) => {
  if (!supabase)
    return res.status(503).json({
      code: "SUPABASE_NOT_CONFIGURED",
      error:
        "Avaliações indisponíveis: configure a conexão com o Supabase no servidor.",
    });
  const productId = Number(req.params.productId);
  if (!Number.isInteger(productId) || productId < 1 || productId > 10000)
    return res.status(400).json({ error: "Produto inválido." });
  try {
    const { data, error } = await supabase
      .from("product_reviews")
      .select(
        "id,product_id,user_id,author_name,rating,comment,created_at,updated_at",
      )
      .eq("product_id", productId)
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) {
      if (isMissingReviewsTable(error)) return reviewsSchemaUnavailable(res);
      throw error;
    }
    const token = String(req.get("authorization") || "").replace(
      /^Bearer\s+/i,
      "",
    );
    let viewerId = null;
    if (token) {
      const { data: authData } = await supabase.auth.getUser(token);
      viewerId = authData?.user?.id || null;
    }
    const reviews = (data || []).map(({ ...review }) => ({
      ...review,
      is_mine: Boolean(viewerId && review.user_id === viewerId),
    }));
    res.set("Cache-Control", "private, no-store");
    return res.json({
      reviews: reviews.map(({ user_id, ...review }) => review),
    });
  } catch (error) {
    console.error("Product reviews:", error.code || "UNKNOWN", error.message);
    return res
      .status(500)
      .json({ error: "Não foi possível carregar as avaliações." });
  }
});
app.post("/api/products/:productId/reviews", async (req, res) => {
  const user = await customerFromRequest(req, res);
  if (!user) return;
  if (!supabase)
    return res.status(503).json({
      code: "SUPABASE_NOT_CONFIGURED",
      error:
        "Avaliações indisponíveis: configure a conexão com o Supabase no servidor.",
    });
  const productId = Number(req.params.productId);
  const rating = Number(req.body?.rating);
  const comment = String(req.body?.comment || "").trim();
  if (!Number.isInteger(productId) || productId < 1 || productId > 10000)
    return res.status(400).json({ error: "Produto inválido." });
  if (!Number.isInteger(rating) || rating < 1 || rating > 5)
    return res
      .status(400)
      .json({ error: "Escolha uma nota de 1 a 5 estrelas." });
  if (comment.length > 1000)
    return res
      .status(400)
      .json({ error: "O comentário deve ter no máximo 1.000 caracteres." });
  try {
    const { data, error } = await supabase
      .from("product_reviews")
      .upsert(
        {
          product_id: productId,
          user_id: user.id,
          author_name: publicReviewName(user.displayName),
          rating,
          comment: comment || null,
        },
        { onConflict: "product_id,user_id" },
      )
      .select(
        "id,product_id,user_id,author_name,rating,comment,created_at,updated_at",
      )
      .single();
    if (error) {
      if (isMissingReviewsTable(error)) return reviewsSchemaUnavailable(res);
      throw error;
    }
    return res.json({ review: data, message: "Sua avaliação foi salva." });
  } catch (error) {
    console.error(
      "Save product review:",
      error.code || "UNKNOWN",
      error.message,
    );
    return res
      .status(500)
      .json({ error: "Não foi possível salvar sua avaliação." });
  }
});
app.get("/api/products", async (_req, res) => {
  if (!supabase)
    return res
      .status(503)
      .json({ error: "Catálogo temporariamente indisponível." });
  const { data, error } = await supabase
    .from("products")
    .select("id,name,category,price_cents,stock,image_url,active")
    .eq("active", true)
    .order("id");
  if (error)
    return res
      .status(503)
      .json({ error: "Não foi possível carregar o catálogo." });
  return res
    .set("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300")
    .json(
      (data || []).map((p) => ({
        id: Number(p.id),
        name: p.name,
        category: p.category,
        price: Number(p.price_cents) / 100,
        stock: Number(p.stock || 0),
        image: p.image_url || null,
      })),
    );
});
app.get("/api/products/:productId/variants", async (req, res) => {
  if (!supabase)
    return res.status(503).json({ error: "Estoque indisponível." });
  const productId = Number(req.params.productId);
  if (!Number.isInteger(productId) || productId < 1 || productId > 10000)
    return res.status(400).json({ error: "Produto inválido." });
  const { data, error } = await supabase
    .from("product_variants")
    .select("color_index,size,stock")
    .eq("product_id", productId)
    .eq("active", true)
    .order("color_index")
    .order("size");
  if (error) {
    const missing =
      error.code === "42P01" ||
      error.code === "PGRST205" ||
      /product_variants.*(does not exist|schema cache|could not find)/i.test(
        String(error.message || ""),
      );
    if (missing) return res.json({ managed: false, variants: [] });
    return res
      .status(503)
      .json({ error: "Não foi possível consultar as variações." });
  }
  return res
    .set("Cache-Control", "public, max-age=20, stale-while-revalidate=60")
    .json({
      managed: (data || []).length > 0,
      variants: (data || []).map((variant) => ({
        colorIndex: Number(variant.color_index),
        size: Number(variant.size),
        stock: Number(variant.stock),
      })),
    });
});
app.get("/api/health", async (_req, res) => {
  let databaseOk = false;
  let reviewsConfigured = false;
  if (supabase) {
    const [productsCheck, reviewsCheck] = await Promise.all([
      supabase
        .from("products")
        .select("id", { head: true, count: "exact" })
        .limit(1),
      supabase
        .from("product_reviews")
        .select("id", { head: true, count: "exact" })
        .limit(1),
    ]);
    databaseOk = !productsCheck.error;
    reviewsConfigured = !reviewsCheck.error;
  }
  res.status(databaseOk ? 200 : 503).json({
    ok: databaseOk,
    databaseConfigured: supabaseConfigured,
    databaseOk,
    reviewsConfigured,
    paymentConfigured: Boolean(
      MP_ACCESS_TOKEN &&
      baseUrlConfigured &&
      databaseOk &&
      (process.env.VERCEL !== "1" || MP_WEBHOOK_SECRET),
    ),
    webhookConfigured: Boolean(MP_WEBHOOK_SECRET),
    environment: process.env.NODE_ENV || "development",
  });
});
app.post("/api/coupons/validate", async (req, res) => {
  const code = safeString(req.body?.code, 32).toUpperCase();
  if (!code)
    return res.status(400).json({ error: "Digite um cupom para validar." });
  const fixedCoupon = COUPONS[code];
  if (fixedCoupon)
    return res.json({
      valid: true,
      coupon: {
        type: fixedCoupon.type,
        value: fixedCoupon.value,
        label: fixedCoupon.label,
      },
    });
  if (!supabase)
    return res.status(503).json({
      code: "SUPABASE_NOT_CONFIGURED",
      error:
        "Cupons do PASSO CLUB indisponíveis: configure o Supabase no servidor.",
    });
  try {
    const { data: rewardCoupon, error } = await supabase
      .from("customer_reward_coupons")
      .select(
        "id,user_id,coupon_type,coupon_value,expires_at,used_at,reserved_order_id",
      )
      .eq("code", code)
      .maybeSingle();
    if (error) throw error;
    if (
      !rewardCoupon ||
      rewardCoupon.used_at ||
      rewardCoupon.reserved_order_id ||
      (rewardCoupon.expires_at &&
        new Date(rewardCoupon.expires_at) < new Date())
    )
      return res
        .status(400)
        .json({ error: "Cupom inválido, expirado ou já utilizado." });
    const email = safeString(req.body?.email, 180).toLowerCase();
    const { data: owner, error: ownerError } =
      await supabase.auth.admin.getUserById(rewardCoupon.user_id);
    if (ownerError) throw ownerError;
    if (!email || email !== String(owner?.user?.email || "").toLowerCase())
      return res.status(403).json({
        error:
          "Informe o e-mail cadastrado no PASSO CLUB para utilizar este cupom.",
      });
    const label =
      rewardCoupon.coupon_type === "shipping"
        ? "Frete grátis"
        : `${rewardCoupon.coupon_value}% de desconto`;
    return res.json({
      valid: true,
      coupon: {
        type: rewardCoupon.coupon_type,
        value: Number(rewardCoupon.coupon_value),
        label,
      },
    });
  } catch (error) {
    console.error("Coupon validation:", error.message);
    return res.status(500).json({ error: "Não foi possível validar o cupom." });
  }
});
app.post("/api/shipping/quote", async (req, res) => {
  try {
    const quote = quoteShipping({ cep: req.body?.cep, items: req.body?.items });
    res.set("Cache-Control", "no-store").json(quote);
  } catch (error) {
    res
      .status(400)
      .json({ error: error.message || "Não foi possível calcular o frete." });
  }
});
app.get("/api/cron/shipping-simulation", async (req, res) => {
  const secret = String(process.env.CRON_SECRET || "");
  const authorization = String(req.get("authorization") || "");
  if (!secret || authorization !== `Bearer ${secret}`)
    return res.status(401).json({ error: "Não autorizado." });
  if (!supabase)
    return res.status(503).json({ error: "Banco de dados indisponível." });
  const stages = [
    {
      after: 2,
      status: "posted",
      orderStatus: "shipped",
      event: "Objeto postado",
      description:
        "Pedido preparado e encaminhado para a unidade de distribuição PASSO. (movimentação simulada)",
      location: "Centro de distribuição PASSO",
    },
    {
      after: 8,
      status: "in_transit",
      orderStatus: "shipped",
      event: "in_transit",
      description:
        "Objeto em trânsito entre unidades logísticas. (movimentação simulada)",
      location: "Unidade de tratamento",
    },
    {
      after: 18,
      status: "out_for_delivery",
      orderStatus: "shipped",
      event: "out_for_delivery",
      description:
        "Objeto saiu para entrega ao destinatário. (movimentação simulada)",
      location: "Unidade de distribuição local",
    },
    {
      after: 30,
      status: "delivered",
      orderStatus: "delivered",
      event: "delivered",
      description: "Objeto entregue ao destinatário. (movimentação simulada)",
      location: "Endereço de entrega",
    },
  ];
  try {
    const { data: orders, error } = await supabase
      .from("orders")
      .select(
        "id,status,tracking_simulation_started_at,shipping_status,shipped_at,delivered_at",
      )
      .eq("tracking_simulation_enabled", true)
      .in("status", ["paid", "approved", "processing", "shipped"])
      .limit(100);
    if (error) throw error;
    let updated = 0;
    for (const order of orders || []) {
      if (order.shipping_status === "delivered") continue;
      const started = order.tracking_simulation_started_at
        ? new Date(order.tracking_simulation_started_at).getTime()
        : Date.now();
      const elapsed = (Date.now() - started) / 60000;
      const eligible = stages.filter((item) => elapsed >= item.after);
      if (!eligible.length) continue;
      for (const stage of eligible) {
        const { data: prior, error: priorError } = await supabase
          .from("passo_delivery_events")
          .select("id")
          .eq("order_id", order.id)
          .eq("event", stage.event)
          .limit(1);
        if (priorError) throw priorError;
        if (prior?.length) continue;
        const { error: eventError } = await supabase
          .from("passo_delivery_events")
          .insert({
            order_id: order.id,
            event: stage.event,
            status: stage.status,
            description: stage.description,
            location: stage.location,
            source: "system",
          });
        if (eventError) throw eventError;
        updated++;
      }
      const latest = eligible[eligible.length - 1];
      if (order.shipping_status !== latest.status) {
        const timestamp = new Date().toISOString();
        const patch = {
          shipping_status: latest.status,
          status: latest.orderStatus,
          updated_at: timestamp,
        };
        if (!order.shipped_at) patch.shipped_at = timestamp;
        if (latest.status === "delivered" && !order.delivered_at)
          patch.delivered_at = timestamp;
        const { error: updateError } = await supabase
          .from("orders")
          .update(patch)
          .eq("id", order.id);
        if (updateError) throw updateError;
      }
    }
    res
      .set("Cache-Control", "no-store")
      .json({ success: true, processed: (orders || []).length, updated });
  } catch (error) {
    console.error("Shipping simulation cron:", error.message);
    res
      .status(500)
      .json({ error: "Falha ao processar as movimentações simuladas." });
  }
});
app.post("/api/orders", async (req, res) => {
  if (!requireServices(res)) return;
  let reservedOrderId = null;
  let orderStage = "validar dados";
  try {
    const { customer, errors } = validateCustomer(req.body?.customer);
    if (errors.length) return res.status(400).json({ error: errors.join(" ") });
    const paymentMethod = String(req.body?.paymentMethod || "pix");
    if (!Object.hasOwn(paymentTypes, paymentMethod))
      return res
        .status(400)
        .json({ error: "Selecione uma forma de pagamento válida." });
    const requestId = req.get("Idempotency-Key") || req.body?.requestId;
    if (!isUuid(requestId))
      return res.status(400).json({
        error:
          "Chave de tentativa inválida. Atualize a página e tente novamente.",
      });
    orderStage = "consultar pedido existente no Supabase";
    const { data: existing, error: existingError } = await supabase
      .from("orders")
      .select("id,status,checkout_url")
      .eq("client_request_id", requestId)
      .maybeSingle();
    if (existingError) throw existingError;
    if (existing?.checkout_url && existing.status !== "error")
      return res.json({
        orderId: existing.id,
        checkoutUrl: existing.checkout_url,
      });
    if (existing?.status === "creating")
      return res.status(409).json({
        error: "Este pedido já está sendo preparado. Aguarde alguns segundos.",
      });
    orderStage = "validar produtos no Supabase";
    const items = await buildItems(req.body?.items);
    const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
    const couponCode = safeString(req.body?.couponCode, 32).toUpperCase();
    let coupon = couponCode ? COUPONS[couponCode] : null;
    let rewardCouponId = null;
    if (couponCode && !coupon) {
      const { data: ownedCoupon, error: couponError } = await supabase
        .from("customer_reward_coupons")
        .select(
          "id,user_id,coupon_type,coupon_value,expires_at,used_at,reserved_order_id",
        )
        .eq("code", couponCode)
        .maybeSingle();
      if (couponError) throw couponError;
      const checkoutEmail = safeString(
        req.body?.customer?.email,
        180,
      ).toLowerCase();
      if (
        !ownedCoupon ||
        ownedCoupon.used_at ||
        ownedCoupon.reserved_order_id ||
        (ownedCoupon.expires_at &&
          new Date(ownedCoupon.expires_at) < new Date())
      )
        return res
          .status(400)
          .json({ error: "Cupom inválido, expirado ou já utilizado." });
      const { data: couponOwner, error: ownerError } =
        await supabase.auth.admin.getUserById(ownedCoupon.user_id);
      if (ownerError) throw ownerError;
      if (
        !checkoutEmail ||
        checkoutEmail !== String(couponOwner?.user?.email || "").toLowerCase()
      )
        return res.status(400).json({
          error:
            "Este cupom pertence a outra conta. Informe o e-mail cadastrado no PASSO CLUB.",
        });
      coupon = {
        type: ownedCoupon.coupon_type,
        value: Number(ownedCoupon.coupon_value),
      };
      rewardCouponId = ownedCoupon.id;
    }
    if (couponCode && !coupon)
      return res.status(400).json({ error: "Cupom inválido ou expirado." });
    const discount =
      coupon?.type === "percent"
        ? Math.round((subtotal * coupon.value) / 100)
        : 0;
    const shippingQuote = verifyShippingQuote(req.body?.shippingQuoteToken, {
      cep: customer.cep,
      items: req.body?.items,
    });
    if (!shippingQuote)
      return res.status(400).json({
        error:
          "A cotação do frete expirou ou não corresponde ao endereço e aos produtos. Calcule novamente.",
      });
    const shipping = coupon?.type === "shipping" ? 0 : shippingQuote.priceCents;
    const total = Math.max(0, subtotal - discount) + shipping;
    const id = crypto.randomUUID();
    const itemSnapshot = items.map(
      ({
        id: productId,
        name,
        category,
        price,
        qty,
        lineTotal,
        image,
        colorIndex,
        size,
        inventoryMode,
      }) => ({
        id: productId,
        name,
        category,
        unitPriceCents: price,
        qty,
        lineTotalCents: lineTotal,
        image,
        colorIndex,
        size,
        inventoryMode,
      }),
    );
    const timestamp = now();
    const orderPayload = {
      id,
      order_number: `PASSO-${Date.now().toString(36).toUpperCase()}-${id.slice(0, 6).toUpperCase()}`,
      client_request_id: requestId,
      customer,
      items: itemSnapshot,
      subtotal_cents: subtotal,
      discount_cents: discount,
      coupon_code: couponCode || null,
      shipping_cents: shipping,
      total_cents: total,
      shipping_provider: "manual",
      shipping_service: `${shippingQuote.service.toUpperCase()} (simulado)`,
      shipping_status: "pending",
      shipping_cost_cents: shipping,
      shipping_eta_days: shippingQuote.maxDays,
      shipping_quote: {
        simulated: true,
        weight_kg: shippingQuote.weightKg,
        destination_cep: shippingQuote.cep,
        service: shippingQuote.service,
        price_cents: shipping,
      },
      tracking_simulation_enabled: true,
      tracking_simulation_started_at: null,
      status: "creating",
      status_detail: null,
      payment_provider: "mercado_pago",
      payment_method: paymentMethod,
      created_at: timestamp,
      updated_at: timestamp,
    };
    orderStage = "salvar pedido no Supabase";
    const { error: insertError } = await supabase
      .from("orders")
      .insert(orderPayload);
    if (insertError) {
      if (insertError.code === "23505") {
        const { data: duplicate } = await supabase
          .from("orders")
          .select("id,status,checkout_url")
          .eq("client_request_id", requestId)
          .maybeSingle();
        if (duplicate?.checkout_url)
          return res.json({
            orderId: duplicate.id,
            checkoutUrl: duplicate.checkout_url,
          });
        return res.status(409).json({
          error:
            "O pedido já está sendo processado. Aguarde e tente novamente.",
        });
      }
      throw insertError;
    }
    orderStage = "reservar estoque no Supabase";
    const { error: stockError } = await supabase.rpc("reserve_product_stock", {
      p_items: items.map((item) => ({
        id: item.id,
        qty: item.qty,
        colorIndex: item.colorIndex,
        size: item.size,
        inventoryMode: item.inventoryMode,
      })),
    });
    if (stockError) {
      await supabase
        .from("orders")
        .update({
          status: "error",
          status_detail: "Estoque insuficiente ou indisponível.",
          updated_at: now(),
        })
        .eq("id", id);
      return res.status(409).json({
        error:
          "Um ou mais produtos ficaram sem estoque suficiente. Atualize a sacola e tente novamente.",
      });
    }
    reservedOrderId = id;
    const nameParts = customer.name.split(/\s+/);
    const firstName = nameParts.shift();
    const lastName = nameParts.join(" ") || firstName;
    const discountShares = items.map((item) => {
      const exact = subtotal > 0 ? (discount * item.lineTotal) / subtotal : 0;
      return { cents: Math.floor(exact), remainder: exact - Math.floor(exact) };
    });
    let centsLeft =
      discount - discountShares.reduce((sum, share) => sum + share.cents, 0);
    discountShares
      .map((share, index) => ({ ...share, index }))
      .sort((a, b) => b.remainder - a.remainder)
      .slice(0, centsLeft)
      .forEach(({ index }) => {
        discountShares[index].cents += 1;
      });
    const payloadItems = [];
    items.forEach((item, index) => {
      const lineTotalAfterDiscount =
        item.lineTotal - discountShares[index].cents;
      const baseUnitPrice = Math.floor(lineTotalAfterDiscount / item.qty);
      const higherPriceQty = lineTotalAfterDiscount - baseUnitPrice * item.qty;
      const common = {
        external_code: `PASSO-${item.id}-${item.colorIndex}-${item.size}`,
        title: `${item.name} — Tamanho ${item.size}`,
        description: `Tênis Passo — ${item.category} — tamanho ${item.size} — cor ${item.colorIndex + 1}`,
        picture_url: BASE_URL.startsWith("https://")
          ? new URL(item.image, `${BASE_URL}/`).href
          : undefined,
      };
      if (item.qty - higherPriceQty > 0)
        payloadItems.push({
          ...common,
          quantity: item.qty - higherPriceQty,
          unit_price: money(baseUnitPrice).toFixed(2),
        });
      if (higherPriceQty > 0)
        payloadItems.push({
          ...common,
          quantity: higherPriceQty,
          unit_price: money(baseUnitPrice + 1).toFixed(2),
        });
    });
    if (shipping > 0)
      payloadItems.push({
        external_code: "PASSO-FRETE",
        title: "Frete",
        description: "Entrega do pedido Passo",
        quantity: 1,
        unit_price: money(shipping).toFixed(2),
      });
    const phoneDigits = customer.phone;
    const mpPayload = {
      type: "online",
      total_amount: money(total).toFixed(2),
      external_reference: id,
      processing_mode: "manual",
      capture_mode: "automatic_async",
      expiration_time: "P1D",
      payer: {
        email: customer.email,
        first_name: firstName,
        last_name: lastName,
        phone: {
          area_code: phoneDigits.slice(0, 2),
          number: phoneDigits.slice(2),
        },
        address: {
          zip_code: customer.cep,
          street_name: customer.address,
          street_number: customer.number,
          neighborhood: customer.neighborhood,
          city: customer.city,
          state: customer.state,
        },
      },
      config: {
        online: {
          success_url: `${BASE_URL}/pedido-status.html?order=${encodeURIComponent(id)}&result=success`,
          failure_url: `${BASE_URL}/pedido-status.html?order=${encodeURIComponent(id)}&result=failure`,
          pending_url: `${BASE_URL}/pedido-status.html?order=${encodeURIComponent(id)}&result=pending`,
          callback_url: `${BASE_URL}/api/webhooks/mercadopago`,
          auto_return: "approved",
        },
        payment_method: { not_allowed_types: paymentTypes[paymentMethod] },
      },
      items: payloadItems,
    };
    if (rewardCouponId) {
      const { data: reservedCoupon, error: reserveError } = await supabase
        .from("customer_reward_coupons")
        .update({
          reserved_order_id: id,
          reserved_at: now(),
        })
        .eq("id", rewardCouponId)
        .is("used_at", null)
        .is("reserved_order_id", null)
        .gt("expires_at", now())
        .select("id")
        .maybeSingle();

      if (reserveError) throw reserveError;

      if (!reservedCoupon) {
        await supabase
          .from("orders")
          .update({
            status: "error",
            status_detail: "Cupom indisponível ou já reservado.",
            updated_at: now(),
          })
          .eq("id", id);

        await releaseStock(id);

        return res.status(409).json({
          error:
            "Este cupom já foi utilizado, reservado ou expirou. Escolha outro cupom.",
        });
      }
    }
    orderStage = "enviar pedido ao Mercado Pago";
    const mpResponse = await fetch("https://api.mercadopago.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${MP_ACCESS_TOKEN}`,
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-Idempotency-Key": id,
      },
      body: JSON.stringify(mpPayload),
    });
    const mpData = await mpResponse.json().catch(() => ({}));
    if (!mpResponse.ok || !mpData.checkout_url || !mpData.id) {
      await supabase
        .from("orders")
        .update({
          status: "error",
          status_detail: safeString(
            mpData.message ||
              mpData.cause?.[0]?.description ||
              "Falha ao criar checkout no Mercado Pago",
            200,
          ),
          updated_at: now(),
        })
        .eq("id", id);
      await releaseStock(id);
      if (rewardCouponId && !mpResponse.ok) {
        const { error: couponReleaseError } = await supabase
          .from("customer_reward_coupons")
          .update({
            reserved_order_id: null,
            reserved_at: null,
          })
          .eq("id", rewardCouponId)
          .eq("reserved_order_id", id)
          .is("used_at", null);

        if (couponReleaseError) {
          console.error(
            "Reward coupon release error:",
            couponReleaseError.message,
          );
        }
      }
      const providerDetails = [
        mpData.message,
        ...(Array.isArray(mpData.cause)
          ? mpData.cause.map((cause) => cause?.description || cause?.code)
          : []),
      ]
        .filter((value) => typeof value === "string" && value.trim())
        .map((value) => safeString(value, 180));
      console.error(
        "Mercado Pago order creation failed:",
        mpResponse.status,
        JSON.stringify({
          error: mpData.error,
          message: mpData.message,
          cause: mpData.cause,
        }).slice(0, 1200),
      );
      return res.status(502).json({
        code: "MERCADOPAGO_ORDER_FAILED",
        error: providerDetails.length
          ? `O Mercado Pago recusou a criação do pagamento: ${[...new Set(providerDetails)].join(" — ")}`
          : "Não foi possível iniciar o pagamento. Confira o Access Token e as configurações da aplicação no Mercado Pago.",
      });
    }
    orderStage = "salvar retorno do Mercado Pago no Supabase";
    const { error: updateError } = await supabase
      .from("orders")
      .update({
        mp_order_id: String(mpData.id),
        payment_reference: String(mpData.id),
        checkout_url: String(mpData.checkout_url),
        status: normalizeStatus(mpData),
        status_detail: safeString(mpData.status_detail || "", 120),
        updated_at: now(),
      })
      .eq("id", id);
    if (updateError) throw updateError;

    await updateRewardCouponForOrder(id, normalizeStatus(mpData));

    return res
      .status(201)
      .json({ orderId: id, checkoutUrl: mpData.checkout_url });
  } catch (error) {
    console.error(
      "Order creation error at stage:",
      orderStage,
      error.message,
      error.stack || "",
    );
    if (
      reservedOrderId &&
      ![
        "enviar pedido ao Mercado Pago",
        "salvar retorno do Mercado Pago no Supabase",
      ].includes(orderStage)
    ) {
      try {
        const { error: couponReleaseError } = await supabase
          .from("customer_reward_coupons")
          .update({
            reserved_order_id: null,
            reserved_at: null,
          })
          .eq("reserved_order_id", reservedOrderId)
          .is("used_at", null);

        if (couponReleaseError) {
          console.error(
            "Reward coupon release error:",
            couponReleaseError.message,
          );
        }
      } catch (releaseError) {
        console.error("Reward coupon release error:", releaseError.message);
      }
    }
    if (reservedOrderId) {
      try {
        await releaseStock(reservedOrderId);
      } catch (releaseError) {
        console.error("Stock release error:", releaseError.message);
      }
      await supabase
        .from("orders")
        .update({
          status: "error",
          status_detail: "Falha ao preparar o pagamento.",
          updated_at: now(),
        })
        .eq("id", reservedOrderId);
    }
    const message = String(error?.message || "");
    const schemaOutdated =
      error?.code === "42703" ||
      error?.code === "PGRST204" ||
      /column .* does not exist|could not find the .* column/i.test(message);
    const missingStockRpc =
      error?.code === "PGRST202" ||
      /function .*reserve_product_stock.* does not exist|could not find the function.*reserve_product_stock/i.test(
        message,
      );
    const statusCode = error.status || (error.code ? 500 : 400);
    const publicMessage = schemaOutdated
      ? "A estrutura da tabela orders está incompleta. Execute supabase/checkout-orders-schema-fix.sql no SQL Editor do Supabase e tente novamente."
      : missingStockRpc
        ? "A função de estoque não está instalada. Execute o arquivo supabase/vercel-production.sql no SQL Editor do Supabase."
        : error.status
          ? "O serviço de pagamento está indisponível no momento. Tente novamente em instantes."
          : error.code
            ? "Não foi possível registrar o pedido no banco de dados. Verifique as migrações do Supabase."
            : error.message || "Não foi possível criar o pedido.";
    return res.status(statusCode).json({ error: publicMessage });
  }
});
app.get("/api/order-status/:id", async (req, res) => {
  res.set("Cache-Control", "no-store, max-age=0");
  if (!supabase)
    return res.status(503).json({ error: "Banco de dados não configurado." });
  const identifier = String(req.params.id || "").trim();
  if (!isUuid(identifier) && !/^[a-f0-9]{8}$/i.test(identifier)) {
    return res.status(400).json({
      error: "Informe o código de 8 caracteres ou o UUID completo do pedido.",
    });
  }
  try {
    const orderId = await resolveOrderIdentifier(identifier);
    if (!orderId)
      return res
        .status(404)
        .json({ error: "Pedido não encontrado. Confira o código informado." });
    let row = await findOrder(orderId);
    if (!row) return res.status(404).json({ error: "Pedido não encontrado." });
    if (
      row.mp_order_id &&
      MP_ACCESS_TOKEN &&
      ["pending", "creating"].includes(row.status)
    ) {
      try {
        const status = await updateOrderStatus(
          row.id,
          await fetchMpOrder(row.mp_order_id),
        );
        if (["rejected", "cancelled"].includes(status))
          await releaseStock(row.id);
        row = await findOrder(row.id);
      } catch (error) {
        console.warn("Order status refresh:", error.message);
      }
    }
    const hasGps =
      row.tracking_lat != null &&
      row.tracking_lng != null &&
      Number.isFinite(Number(row.tracking_lat)) &&
      Number.isFinite(Number(row.tracking_lng));
    const trackingPosition = hasGps
      ? {
          lat: Number(row.tracking_lat),
          lng: Number(row.tracking_lng),
          label: row.tracking_location || "Última localização informada",
          updatedAt: row.tracking_updated_at || null,
          accuracy:
            row.tracking_accuracy == null
              ? null
              : Number(row.tracking_accuracy),
          heading:
            row.tracking_heading == null ? null : Number(row.tracking_heading),
          speed: row.tracking_speed == null ? null : Number(row.tracking_speed),
        }
      : null;
    return res.set("Cache-Control", "no-store").json({
      orderId: row.id,
      status: row.status,
      statusDetail: row.status_detail,
      subtotal: Number(row.subtotal_cents) / 100,
      discount: Number(row.discount_cents || 0) / 100,
      couponCode: row.coupon_code || null,
      shipping: Number(row.shipping_cents) / 100,
      total: Number(row.total_cents) / 100,
      createdAt: row.created_at,
      trackingCode: row.tracking_code || null,
      carrierTrackingCode: row.carrier_tracking_code || null,
      trackingUrl: row.tracking_url || null,
      shippingProvider: row.shipping_provider || null,
      shippingService: row.shipping_service || null,
      shippingStatus: row.shipping_status || null,
      shippingEtaDays: row.shipping_eta_days || null,
      shippingSimulation: Boolean(row.tracking_simulation_enabled),
      shippedAt: row.shipped_at || null,
      deliveredAt: row.delivered_at || null,
      trackingPosition,
      trackingSharingActive:
        Boolean(row.tracking_sharing_active) && row.status === "shipped",
      trackingUpdatedAt: row.tracking_updated_at || null,
      trackingMode: hasGps ? "live_gps" : "waiting",
    });
  } catch (error) {
    console.error("Order status error:", {
      message: error?.message,
      code: error?.code,
      details: error?.details,
      hint: error?.hint,
    });
    const message = String(error?.message || "");
    const missingLookupFunction =
      error?.code === "PGRST202" ||
      /lookup_order_id_by_short_code.*(not find|does not exist)|could not find the function/i.test(
        message,
      );
    const schemaIssue =
      error?.code === "42703" ||
      error?.code === "PGRST204" ||
      /column .* does not exist|could not find the .* column/i.test(message);
    if (missingLookupFunction) {
      return res.status(503).json({
        error:
          "A consulta por código curto ainda não foi ativada no banco. Execute supabase/order-tracking-short-code.sql no SQL Editor do Supabase e tente novamente.",
      });
    }
    if (schemaIssue) {
      return res.status(503).json({
        error:
          "A estrutura do banco está desatualizada. Execute supabase/vercel-production.sql e supabase/ajustes-loja-2026.sql no SQL Editor do Supabase.",
      });
    }
    return res.status(500).json({
      error:
        "Não foi possível consultar o pedido agora. Verifique os logs da função /api/order-status na Vercel.",
    });
  }
});
app.post("/api/webhooks/mercadopago", async (req, res) => {
  if (!supabase || !MP_ACCESS_TOKEN || !MP_WEBHOOK_SECRET)
    return res.status(503).send("Webhook not configured");
  const dataId = String(
    req.query["data.id"] || req.query.id || req.body?.data?.id || "",
  );
  if (!verifyWebhook(req.get("x-signature"), req.get("x-request-id"), dataId))
    return res.status(401).send("Invalid signature");
  try {
    const remote = await fetchMpOrder(dataId);
    const orderId = String(remote.external_reference || "");
    if (isUuid(orderId)) {
      const { data: row, error } = await supabase
        .from("orders")
        .select("id,mp_order_id")
        .eq("id", orderId)
        .maybeSingle();
      if (error) throw error;
      if (row && (!row.mp_order_id || row.mp_order_id === String(remote.id))) {
        const status = await updateOrderStatus(row.id, remote);
        if (["rejected", "cancelled"].includes(status))
          await releaseStock(row.id);
      }
    }
    return res.sendStatus(200);
  } catch (error) {
    console.error("Mercado Pago webhook error:", error.message);
    return res.sendStatus(500);
  }
});
if (process.env.VERCEL !== "1") {
  app.use(
    express.static(SITE_ROOT, {
      extensions: ["html"],
      maxAge: process.env.NODE_ENV === "production" ? "1h" : 0,
    }),
  );
  app.use((req, res) =>
    req.path.startsWith("/api/")
      ? res.status(404).json({ error: "Endpoint não encontrado." })
      : res.status(404).send("Página não encontrada."),
  );
}
export default app;
if (process.env.VERCEL !== "1" && process.env.NODE_ENV !== "test") {
  app.listen(PORT, () => console.log(`PASSO LABS API running at ${BASE_URL}`));
}
