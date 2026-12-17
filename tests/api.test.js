import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
process.env.NODE_ENV = 'test';
for (const key of [
    'SUPABASE_URL',
    'SUPABASE_ANON_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
    'MP_ACCESS_TOKEN',
    'MP_WEBHOOK_SECRET',
])
    process.env[key] = '';
const { default: app } = await import('../server/server.js');
const server = createServer(app);
let baseUrl;
before(async () => {
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    baseUrl = `http://127.0.0.1:${address.port}`;
});
after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});
test('health informa serviços ausentes sem derrubar o processo', async () => {
    const response = await fetch(`${baseUrl}/api/health`);
    const data = await response.json();
    assert.equal(response.status, 503);
    assert.equal(data.databaseConfigured, false);
    assert.equal(data.databaseOk, false);
    assert.equal(data.reviewsConfigured, false);
});
test('rota de avaliações retorna erro de configuração explícito', async () => {
    const response = await fetch(`${baseUrl}/api/products/1/reviews`);
    const data = await response.json();
    assert.equal(response.status, 503);
    assert.equal(data.code, 'SUPABASE_NOT_CONFIGURED');
});
test('cupons fixos continuam disponíveis sem banco de dados', async () => {
    const response = await fetch(`${baseUrl}/api/coupons/validate`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ code: 'PASSO2026' }),
    });
    const data = await response.json();
    assert.equal(response.status, 200);
    assert.equal(data.valid, true);
    assert.equal(data.coupon.value, 10);
});
test('cupons de recompensa informam quando o Supabase não está configurado', async () => {
    const response = await fetch(`${baseUrl}/api/coupons/validate`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ code: 'CLUB123' }),
    });
    const data = await response.json();
    assert.equal(response.status, 503);
    assert.equal(data.code, 'SUPABASE_NOT_CONFIGURED');
});

