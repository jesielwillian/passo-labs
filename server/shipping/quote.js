import crypto from "node:crypto";
const ORIGIN_CEP = String(process.env.PASSO_ORIGIN_CEP || "01001000").replace(
  /\D/g,
  "",
);
const getSecret = () =>
  process.env.SHIPPING_QUOTE_SECRET ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  "";
const money = (n) => Math.round(n);
const digits = (v) => String(v || "").replace(/\D/g, "");
export function calculatePackage(items = []) {
  if (!Array.isArray(items) || !items.length || items.length > 30)
    throw new Error("Itens inválidos para cálculo do frete.");
  const pairs = items.reduce((sum, item) => {
    const qty = Number(item.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 99)
      throw new Error("Quantidade inválida para cálculo do frete.");
    return sum + qty;
  }, 0);
  return { weightKg: Math.max(0.9, Math.round(pairs * 0.9 * 10) / 10), pairs };
}
function sign(payload) {
  const secret = getSecret();
  if (!secret)
    throw new Error(
      "Serviço de cotação indisponível: configure SHIPPING_QUOTE_SECRET.",
    );
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", secret)
    .update(body)
    .digest("base64url");
  return `${body}.${signature}`;
}
export function verifyShippingQuote(token, { cep, items }) {
  const secret = getSecret();
  if (!secret || typeof token !== "string") return null;
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;
  const expected = crypto.createHmac("sha256", secret).update(body).digest();
  let received;
  try {
    received = Buffer.from(signature, "base64url");
  } catch {
    return null;
  }
  if (
    received.length !== expected.length ||
    !crypto.timingSafeEqual(received, expected)
  )
    return null;
  try {
    const quote = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    const pack = calculatePackage(items);
    if (
      quote.cep !== digits(cep) ||
      quote.weightKg !== pack.weightKg ||
      quote.expiresAt < Date.now()
    )
      return null;
    return quote;
  } catch {
    return null;
  }
}
export function quoteShipping({ cep, items }) {
  const normalizedCep = digits(cep);
  if (!/^\d{8}$/.test(normalizedCep))
    throw new Error("Informe um CEP de destino válido com 8 dígitos.");
  const pack = calculatePackage(items);
  const originPrefix = Number(ORIGIN_CEP.slice(0, 3));
  const destinationPrefix = Number(normalizedCep.slice(0, 3));
  const postalDistance = Math.abs(destinationPrefix - originPrefix);
  const zone =
    postalDistance < 30
      ? 1
      : postalDistance < 180
        ? 2
        : postalDistance < 400
          ? 3
          : 4;
  const pacBase = [0, 18.9, 24.9, 32.9, 42.9][zone];
  const sedexBase = [0, 29.9, 38.9, 49.9, 64.9][zone];
  const weightExtra = Math.max(0, pack.weightKg - 1) * (zone * 3.2);
  const options = [
    {
      id: "pac",
      name: "PAC",
      provider: "correios_simulado",
      priceCents: money((pacBase + weightExtra) * 100),
      minDays: 5 + zone,
      maxDays: 8 + zone * 2,
    },
    {
      id: "sedex",
      name: "SEDEX",
      provider: "correios_simulado",
      priceCents: money((sedexBase + weightExtra * 1.25) * 100),
      minDays: 2 + zone,
      maxDays: 4 + zone,
    },
  ].map((option) => ({
    ...option,
    quoteToken: sign({
      cep: normalizedCep,
      weightKg: pack.weightKg,
      service: option.id,
      priceCents: option.priceCents,
      minDays: option.minDays,
      maxDays: option.maxDays,
      expiresAt: Date.now() + 20 * 60 * 1000,
    }),
  }));
  return {
    originCep: ORIGIN_CEP,
    destinationCep: normalizedCep,
    weightKg: pack.weightKg,
    simulated: true,
    notice:
      "Valores e prazos estimados para demonstração; não são tarifas oficiais dos Correios.",
    options,
  };
}
