import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../produto.html', import.meta.url), 'utf8');
const script = await readFile(new URL('../assets/js/product-detail.js', import.meta.url), 'utf8');
const storeScript = await readFile(new URL('../assets/js/app.js', import.meta.url), 'utf8');
const css = await readFile(new URL('../assets/css/product-page.css', import.meta.url), 'utf8');
const server = await readFile(new URL('../server/server.js', import.meta.url), 'utf8');
const checkout = await readFile(new URL('../assets/js/checkout.js', import.meta.url), 'utf8');
const checkoutHtml = await readFile(new URL('../checkout.html', import.meta.url), 'utf8');
const admin = await readFile(new URL('../admin/admin.js', import.meta.url), 'utf8');

test('página de produto possui estrutura acessível e carrega o módulo dedicado', () => {
  assert.match(html, /<html lang="pt-BR">/);
  assert.match(html, /id="productContent"/);
  assert.match(html, /id="addToCart"/);
  assert.match(html, /id="reviewsList"/);
  assert.match(html, /assets\/js\/product-detail\.js/);
});

test('catálogo de detalhes cobre os oito produtos atuais', () => {
  for (let id = 1; id <= 8; id += 1) {
    assert.match(script, new RegExp(`\\{ id:${id},name:`), `produto ${id} não encontrado`);
  }
  assert.match(script, /fetch\("\/api\/products"/);
  assert.match(script, /fetch\(`\/api\/products\/\$\{product\.id\}\/reviews`/);
});

test('cards da vitrine apontam para a página individual do produto', () => {
  assert.match(storeScript, /produto\.html\?id=\$\{p\.id\}/);
});


test('página de produto usa a paleta atual e dimensões compactas', () => {
  assert.match(css, /--pd-accent:\s*#99ed25/i);
  assert.match(css, /height:\s*clamp\(300px,\s*49vw,\s*425px\)/);
  assert.match(css, /@keyframes shoe-float/);
  assert.match(css, /rotate\(-5deg\)/);
  assert.match(css, /pd-orbit/);
  assert.doesNotMatch(css, /--pd-accent:#baff00/i);
});

test('estoque por tamanho e cor é consultado e validado no servidor', () => {
  assert.match(script, /\/api\/products\/\$\{product\.id\}\/variants/);
  assert.match(server, /from\("product_variants"\)/);
  assert.match(server, /inventoryMode: managedProducts\.has\(line\.id\) \? "variant" : "product"/);
  assert.match(server, /colorIndex:\s*item\.colorIndex,\s*size:\s*item\.size,\s*inventoryMode:\s*item\.inventoryMode/);
});

test('checkout oferece compartilhamento manual da sacola no WhatsApp', () => {
  assert.match(checkoutHtml, /id="checkoutWhatsApp"/);
  assert.match(checkout, /passo:cart-last-active/);
  assert.match(checkout, /encodeURIComponent\(message\)/);
});

test('painel administrativo exibe ticket médio e alerta de estoque baixo', () => {
  assert.match(admin, /statAov/);
  assert.match(admin, /statLowStock/);
});
