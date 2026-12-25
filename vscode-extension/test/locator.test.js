'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { locate } = require('../src/locator');

const SITE = path.resolve(__dirname, '../../sample-site');
const PLAIN = path.resolve(__dirname, '../../plain-html-sample');

const top = (cands) => cands[0] && `${cands[0].relPath}:${cands[0].line}`;
const has = (cands, where, kind) => cands.some((c) => `${c.relPath}:${c.line}` === where && (!kind || c.kind === kind));

test('Hero heading (Tailwind JSX)', () => {
  const c = locate(SITE, {
    tag: 'h1', text: 'Fresh bread, baked every morning',
    classes: ['text-3xl', 'font-bold', 'text-stone-900'], components: ['Hero', 'App'],
    parents: [{ tag: 'section', classes: ['px-8', 'py-20', 'text-center'] }],
  });
  assert.strictEqual(top(c), 'src/components/Hero.jsx:4');
  assert.ok(c[0].score >= 90, `score ${c[0].score}`);
  assert.ok(!c.some((x) => x.kind === 'data'), 'markup text should not also show up as a data match');
});

test('Button with text on its own line', () => {
  const c = locate(SITE, {
    tag: 'button', text: 'Order now',
    classes: ['mt-8', 'rounded-lg', 'bg-amber-600', 'px-6', 'py-3', 'font-semibold', 'text-white'],
  });
  assert.strictEqual(top(c), 'src/components/Hero.jsx:10');
});

test('Text that lives in a data array is found too', () => {
  const c = locate(SITE, {
    tag: 'h3', text: 'Free delivery', classes: ['text-lg', 'font-semibold'], components: ['Features'],
  });
  assert.ok(has(c, 'src/components/Features.jsx:12', 'markup'), JSON.stringify(c.map((x) => [x.relPath, x.line, x.kind])));
  assert.ok(has(c, 'src/components/Features.jsx:4', 'data'));
});

test('Text with HTML entity (&middot;)', () => {
  const c = locate(SITE, {
    tag: 'footer', text: '© 2026 Bloom Bakery · Made with love in Delhi',
    classes: ['border-t', 'border-stone-200', 'px-8', 'py-6', 'text-center', 'text-xs', 'text-stone-500'],
  });
  assert.strictEqual(top(c), 'src/components/Footer.jsx:3');
});

test('Mapped nav link: markup plus data', () => {
  const c = locate(SITE, { tag: 'a', text: 'Menu', classes: ['hover:text-amber-700'], attrs: { href: '#menu' } });
  assert.ok(has(c, 'src/components/Navbar.jsx:12', 'markup'));
  assert.ok(has(c, 'src/components/Navbar.jsx:1', 'data'));
});

test('Plain HTML + CSS rule', () => {
  const c = locate(PLAIN, { tag: 'h2', text: 'We design calm, useful websites', classes: ['headline'] });
  assert.strictEqual(top(c), 'index.html:14');
  assert.ok(has(c, 'style.css:21', 'css'));
});

test('Exact source reported by framework wins', () => {
  const c = locate(SITE, {
    tag: 'p', text: 'whatever', classes: [],
    source: { fileName: path.join(SITE, 'src/components/Hero.jsx'), lineNumber: 7 },
  });
  assert.strictEqual(top(c), 'src/components/Hero.jsx:7');
  assert.strictEqual(c[0].kind, 'exact');
});

test('Nothing silly for an element that does not exist', () => {
  const c = locate(SITE, { tag: 'h2', text: 'This text is nowhere in the project', classes: ['zz-unknown'] });
  assert.strictEqual(c.length, 0, JSON.stringify(c));
});
