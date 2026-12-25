'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { computeEdit } = require('../src/applier');

const SITE = path.resolve(__dirname, '../../sample-site');
const read = (p) => fs.readFileSync(path.join(SITE, p), 'utf8');
const applyEdit = (src, e) => src.slice(0, e.start) + e.newText + src.slice(e.end);

const heroDesc = { tag: 'h1', text: 'Fresh bread, baked every morning', classes: ['text-3xl', 'font-bold', 'text-stone-900'] };

test('Tailwind swap + add class', () => {
  const file = path.join(SITE, 'src/components/Hero.jsx');
  const src = read('src/components/Hero.jsx');
  const r = computeEdit(src, file, 4, heroDesc, {
    props: { 'font-size': { from: '30px', to: '36px' }, 'font-style': { from: 'normal', to: 'italic' } },
    tailwind: [{ prop: 'font-size', from: 'text-3xl', to: 'text-4xl' }, { prop: 'font-style', from: null, to: 'italic' }],
  });
  const out = applyEdit(src, r.edit);
  assert.match(out, /<h1 className="text-4xl font-bold text-stone-900 italic">/);
  assert.deepStrictEqual(r.manual, []);
  assert.strictEqual(out.split('\n').length, src.split('\n').length);
});

test('Text change in JSX that wraps lines', () => {
  const file = path.join(SITE, 'src/components/Hero.jsx');
  const src = read('src/components/Hero.jsx');
  const r = computeEdit(src, file, 4, heroDesc, { text: { from: 'Fresh bread, baked every morning', to: 'Fresh bread & cakes, every morning' } });
  const out = applyEdit(src, r.edit);
  assert.match(out, /Fresh bread &amp; cakes, every morning/);
  assert.match(out, /<\/h1>/);
});

test('Text inside a data array', () => {
  const file = path.join(SITE, 'src/components/Features.jsx');
  const src = read('src/components/Features.jsx');
  const r = computeEdit(src, file, 4, { tag: 'h3', text: 'Free delivery' }, { text: { from: 'Free delivery', to: "Free 'home' delivery" } }, 'data');
  const out = applyEdit(src, r.edit);
  assert.match(out, /title: 'Free \\'home\\' delivery'/);
});

test('Removing a class', () => {
  const file = path.join(SITE, 'src/components/Hero.jsx');
  const src = read('src/components/Hero.jsx');
  const r = computeEdit(src, file, 4, heroDesc, { tailwind: [{ prop: 'font-weight', from: 'font-bold', to: null }] });
  assert.match(applyEdit(src, r.edit), /<h1 className="text-3xl text-stone-900">/);
});

test('Running the same text fix twice is reported as already done', () => {
  const file = path.join(SITE, 'src/components/Hero.jsx');
  const src = read('src/components/Hero.jsx');
  const change = { text: { from: 'Fresh bread, baked every morning', to: 'Fresh bread every day' } };
  const once = applyEdit(src, computeEdit(src, file, 4, heroDesc, change).edit);
  const twice = computeEdit(once, file, 4, heroDesc, change);
  assert.strictEqual(twice.edit, null);
  assert.deepStrictEqual(twice.manual, []);
  assert.deepStrictEqual(twice.applied, ['text (already there)']);
});

test('Plain CSS site: style changes are reported as manual', () => {
  const plain = path.resolve(__dirname, '../../plain-html-sample/index.html');
  const src = fs.readFileSync(plain, 'utf8');
  const r = computeEdit(src, plain, 13, { tag: 'h2', text: 'We design calm, useful websites', classes: ['headline'] },
    { props: { 'font-size': { from: '40px', to: '48px' } }, tailwind: [] });
  assert.strictEqual(r.edit, null);
  assert.deepStrictEqual(r.manual, ['font-size: 40px → 48px']);
});
