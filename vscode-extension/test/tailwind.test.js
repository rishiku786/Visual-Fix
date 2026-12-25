'use strict';
// Tests the Chrome extension's Tailwind mapper (a browser script) in Node.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../chrome-extension/tailwind.js'), 'utf8'), ctx);
const TW = ctx.window.VFTailwind;
const plain = (x) => JSON.parse(JSON.stringify(x)).map(({ prop, from, to }) => ({ prop, from, to }));

test('all screens: swaps the base class', () => {
  const r = TW.suggest(['text-3xl', 'font-bold'], { 'font-size': { from: '30px', to: '36px' }, 'font-style': { from: 'normal', to: 'italic' } });
  assert.deepStrictEqual(plain(r), [
    { prop: 'font-size', from: 'text-3xl', to: 'text-4xl' },
    { prop: 'font-style', from: null, to: 'italic' },
  ]);
});

test('all screens on a computer edits the active md: class', () => {
  const r = TW.suggest(['text-3xl', 'md:text-5xl'], { 'font-size': { from: '48px', to: '60px' } }, { width: 1280 });
  assert.deepStrictEqual(plain(r), [{ prop: 'font-size', from: 'md:text-5xl', to: 'md:text-6xl' }]);
});

test('phone only: base class changes and computers keep the old size', () => {
  const r = TW.suggest(['text-5xl', 'font-bold'], { 'font-size': { from: '48px', to: '30px' } }, { scope: 'mobile', width: 390 });
  assert.deepStrictEqual(plain(r), [
    { prop: 'font-size', from: 'text-5xl', to: 'text-3xl' },
    { prop: 'font-size', from: null, to: 'md:text-5xl' },
  ]);
});

test('phone only when md: already exists: only the base class changes', () => {
  const r = TW.suggest(['text-3xl', 'md:text-5xl'], { 'font-size': { from: '30px', to: '24px' } }, { scope: 'mobile', width: 390 });
  assert.deepStrictEqual(plain(r), [{ prop: 'font-size', from: 'text-3xl', to: 'text-2xl' }]);
});

test('tablet only and computer only', () => {
  const t = TW.suggest(['p-4'], { 'padding-top': { from: '16px', to: '32px' } }, { scope: 'tablet', width: 820 });
  assert.deepStrictEqual(plain(t), [{ prop: 'padding-top', from: null, to: 'md:pt-8' }, { prop: 'padding-top', from: null, to: 'lg:pt-4' }]);
  const d = TW.suggest(['text-left'], { 'text-align': { from: 'left', to: 'center' } }, { scope: 'desktop' });
  assert.deepStrictEqual(plain(d), [{ prop: 'text-align', from: null, to: 'lg:text-center' }]);
});

test('inline styles of new elements become Tailwind classes', () => {
  const r = TW.fromInline({
    'padding-top': '72px', 'padding-left': '24px', 'margin-left': 'auto', 'max-width': '1100px', display: 'grid',
    'grid-template-columns': 'repeat(3, minmax(0px, 1fr))', gap: '24px', 'font-size': 'clamp(26px, 4vw, 38px)',
    'border-radius': '16px', cursor: 'pointer', 'background-color': 'rgb(225, 36, 84)',
  }, { 'background-color': { '#e12454': 'brand-500' } });
  assert.deepStrictEqual([...r.classes], ['rounded-2xl', 'pt-[72px]', 'pl-6', 'ml-auto', 'max-w-[1100px]', 'grid', 'grid-cols-3', 'gap-6',
    'text-[clamp(26px,_4vw,_38px)]', 'bg-brand-500']);
  assert.deepStrictEqual({ ...r.rest }, { cursor: 'pointer' });
});

test('split shorthands are joined back into short classes', () => {
  const r = TW.fromInline({
    'padding-top': '72px', 'padding-right': '24px', 'padding-bottom': '72px', 'padding-left': '24px',
    'margin-top': '0px', 'margin-right': 'auto', 'margin-bottom': '40px', 'margin-left': 'auto',
    'border-top-left-radius': '999px', 'border-top-right-radius': '999px', 'border-bottom-right-radius': '999px', 'border-bottom-left-radius': '999px',
    'row-gap': '24px', 'column-gap': '24px',
  }, {});
  assert.deepStrictEqual([...r.classes], ['py-[72px]', 'px-6', 'mr-auto', 'mb-10', 'ml-auto', 'rounded-full', 'gap-6']);
  assert.deepStrictEqual({ ...r.rest }, {});
  const m = TW.fromInline({ 'margin-top': '0px', 'margin-right': '0px', 'margin-bottom': '12px', 'margin-left': '0px' }, {});
  assert.deepStrictEqual([...m.classes], ['mb-3']);
});

test("site colour classes are reused instead of hex values", () => {
  const colorMap = { color: { '#e12454': 'brand-500' }, 'background-color': {} };
  const r = TW.suggest(['text-gray-700'], { color: { from: 'rgb(55, 65, 81)', to: 'rgb(225, 36, 84)' } }, { colorMap });
  assert.deepStrictEqual(plain(r), [{ prop: 'color', from: 'text-gray-700', to: 'text-brand-500' }]);
  const r2 = TW.suggest(['text-gray-700'], { color: { from: 'rgb(55, 65, 81)', to: 'rgb(1, 2, 3)' } }, { colorMap });
  assert.strictEqual(r2[0].to, 'text-[#010203]');
  // A see-through version of a site colour keeps its exact value.
  const r3 = TW.fromInline({ 'background-color': 'rgba(225, 36, 84, 0.1)' }, { 'background-color': { '#e12454': 'brand-500' } });
  assert.deepStrictEqual([...r3.classes], ['bg-[#e124541a]']);
});
