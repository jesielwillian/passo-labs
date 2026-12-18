import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../produto.html', import.meta.url), 'utf8');
const script = await readFile(new URL('../assets/js/product-detail.js', import.meta.url), 'utf8');
const storeScript = await readFile(new URL('../assets/js/app.js', import.meta.url), 'utf8');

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
