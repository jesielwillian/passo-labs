import test from "node:test";
import assert from "node:assert/strict";
process.env.SHIPPING_QUOTE_SECRET = "unit-test-secret";
const { quoteShipping, verifyShippingQuote } = await import("../server/shipping/quote.js");
test("gera PAC e SEDEX com peso calculado por quantidade", () => {
    const quote = quoteShipping({ cep: "01310-100", items: [{ id: 1, qty: 2 }] });
    assert.equal(quote.weightKg, 1.8);
    assert.deepEqual(quote.options.map((option) => option.id), ["pac", "sedex"]);
    assert.ok(quote.options[0].priceCents > 0);
    assert.ok(quote.options[1].priceCents > quote.options[0].priceCents);
});
test("assina cotação e valida CEP e peso no servidor", () => {
    const items = [{ id: 1, qty: 1 }];
    const quote = quoteShipping({ cep: "01310100", items });
    assert.ok(verifyShippingQuote(quote.options[0].quoteToken, { cep: "01310100", items }));
    assert.equal(verifyShippingQuote(quote.options[0].quoteToken, { cep: "20040002", items }), null);
    assert.equal(verifyShippingQuote(quote.options[0].quoteToken, { cep: "01310100", items: [{ id: 1, qty: 2 }] }), null);
    assert.equal(verifyShippingQuote(`${quote.options[0].quoteToken}x`, { cep: "01310100", items }), null);
});
test("rejeita CEP e itens inválidos", () => {
    assert.throws(() => quoteShipping({ cep: "123", items: [{ id: 1, qty: 1 }] }));
    assert.throws(() => quoteShipping({ cep: "01310100", items: [] }));
});

