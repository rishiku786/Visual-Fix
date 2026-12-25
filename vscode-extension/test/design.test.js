'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { computeEdit } = require('../src/applier');
const { replaceColor, replaceFont } = require('../src/theme');

const run = (src, file, line, d, change) => {
  const r = computeEdit(src, file, line, d, change);
  return { ...r, out: r.edit ? src.slice(0, r.edit.start) + r.edit.newText + src.slice(r.edit.end) : src };
};

const HTML = [
  '<main>',
  '  <section class="hero">',
  '    <h1 class="title">Hello</h1>',
  '    <p class="intro">Intro</p>',
  '  </section>',
  '  <section class="cards">',
  '    <div class="card">A</div>',
  '    <div class="card">B</div>',
  '    <div class="card">C</div>',
  '  </section>',
  '</main>',
].join('\n');
const F = 'C:/site/index.html';
const h1 = { tag: 'h1', text: 'Hello', classes: ['title'] };

test('insert after, before and inside keep indentation', () => {
  const after = run(HTML, F, 3, h1, { insert: { where: 'after', html: '<p class="x">New</p>' } });
  assert.match(after.out, /<h1 class="title">Hello<\/h1>\n    <p class="x">New<\/p>\n    <p class="intro">/);
  const before = run(HTML, F, 3, h1, { insert: { where: 'before', html: '<span>Badge</span>' } });
  assert.match(before.out, /\n    <span>Badge<\/span>\n    <h1/);
  const inside = run(HTML, F, 2, { tag: 'section', classes: ['hero'] }, { insert: { where: 'inside', html: '<div>\n  <b>Hi</b>\n</div>' } });
  assert.match(inside.out, /<p class="intro">Intro<\/p>\n    <div>\n      <b>Hi<\/b>\n    <\/div>\n  <\/section>/);
});

test('insert uses the JSX version in .jsx files', () => {
  const src = 'export default () => (\n  <div>\n    <h1 className="t">Hi</h1>\n  </div>\n);\n';
  const r = run(src, 'C:/a/A.jsx', 3, { tag: 'h1', text: 'Hi', classes: ['t'] }, { insert: { where: 'after', html: '<p class="a">x</p>', jsx: '<p className="a">x</p>' } });
  assert.match(r.out, /<h1 className="t">Hi<\/h1>\n    <p className="a">x<\/p>/);
});

test('adding next to a React component root wraps both in a fragment', () => {
  const src = 'export default function Hero() {\n  return (\n    <section className="hero">\n      <h1>Hi</h1>\n    </section>\n  );\n}\n';
  const r = run(src, 'C:/a/Hero.jsx', 3, { tag: 'section', classes: ['hero'] }, { insert: { where: 'after', html: '<section class="n">New</section>', jsx: '<section className="n">New</section>' } });
  assert.strictEqual(r.out, 'export default function Hero() {\n  return (\n    <>\n      <section className="hero">\n        <h1>Hi</h1>\n      </section>\n      <section className="n">New</section>\n    </>\n  );\n}\n');
});

test('group wraps the next siblings in a box, ungroup removes it', () => {
  const g = run(HTML, F, 7, { tag: 'div', text: 'A', classes: ['card'] }, { group: { count: 2, open: { html: '<div class="flex gap-4">' } } });
  assert.match(g.out, /\n    <div class="flex gap-4">\n      <div class="card">A<\/div>\n      <div class="card">B<\/div>\n    <\/div>\n    <div class="card">C<\/div>/);
  const u = run(g.out, F, 7, { tag: 'div', classes: ['flex', 'gap-4'] }, { dom: { unwrap: true } });
  assert.ok(!u.out.includes('flex gap-4'));
  assert.match(u.out, /<div class="card">A<\/div>[\s\S]*<div class="card">B<\/div>/);
});

test('a new group that was dragged elsewhere is wrapped, then moved', () => {
  const g = run(HTML, F, 7, { tag: 'div', text: 'A', classes: ['card'] }, {
    group: { count: 2, open: { html: '<div class="pair">' }, moveTo: { where: 'before', target: { tag: 'h1', text: 'Hello', classes: ['title'] } } },
  });
  const lines = g.out.split('\n').map((l) => l.trim());
  assert.deepStrictEqual(lines.slice(1, 7), ['<section class="hero">', '<div class="pair">', '<div class="card">A</div>', '<div class="card">B</div>', '</div>', '<h1 class="title">Hello</h1>']);
  assert.match(g.out, /\n    <div class="pair">\n      <div class="card">A<\/div>/);
});

test('moving several items one after another keeps their order', () => {
  let src = HTML;
  const a = run(src, F, 7, { tag: 'div', text: 'A', classes: ['card'] }, { dom: { moveTo: { where: 'before', target: h1 } } });
  src = a.out;
  const b = run(src, F, 8, { tag: 'div', text: 'B', classes: ['card'] }, { dom: { moveTo: { where: 'after', target: { tag: 'div', text: 'A', classes: ['card'] } } } });
  const lines = b.out.split('\n').map((l) => l.trim());
  assert.deepStrictEqual(lines.slice(2, 5), ['<div class="card">A</div>', '<div class="card">B</div>', '<h1 class="title">Hello</h1>']);
});

test('drag-move puts the element after the drop target', () => {
  const r = run(HTML, F, 4, { tag: 'p', text: 'Intro', classes: ['intro'] }, { dom: { moveTo: { where: 'after', target: { tag: 'div', text: 'B', classes: ['card'] } } } });
  const lines = r.out.split('\n').map((l) => l.trim());
  assert.deepStrictEqual(lines.slice(5, 9), ['<div class="card">A</div>', '<div class="card">B</div>', '<p class="intro">Intro</p>', '<div class="card">C</div>']);
  assert.match(r.out, /\n    <p class="intro">Intro<\/p>/);
});

test('locate reads the editor text (unsaved edits) when the editor provides it', () => {
  const fs = require('fs'); const os = require('os'); const path = require('path');
  const { locate, setReader } = require('../src/locator');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vf-'));
  const file = path.join(dir, 'index.html');
  fs.writeFileSync(file, '<main>\n<h1 class="t">Hi</h1>\n</main>\n');
  setReader((f) => (f === file ? '<main>\n<p>new</p>\n<p>new</p>\n<h1 class="t">Hi</h1>\n</main>\n' : null));
  try {
    assert.strictEqual(locate(dir, { tag: 'h1', text: 'Hi', classes: ['t'] })[0].line, 4);
  } finally { setReader(null); }
});

test('theme colour: hex values and Tailwind colour classes', () => {
  const src = '.btn{background:#E12454} .x{color:#e12454aa}\n<a class="bg-rose-600 text-white hover:bg-rose-600">x</a>';
  const r = replaceColor(src, '#e12454', '#2563eb', ['rose-600']);
  assert.strictEqual(r.count, 3);
  assert.match(r.text, /background:#2563eb/);
  assert.match(r.text, /color:#e12454aa/);
  assert.match(r.text, /class="bg-\[#2563eb\] text-white hover:bg-\[#2563eb\]"/);
});

test('theme colour keeps your own colour classes (brand-500) and only updates the definition', () => {
  const src = "colors: { brand: { 500: '#e12454' } }\n<a class=\"text-brand-500 bg-rose-600\">x</a>";
  const r = replaceColor(src, '#e12454', '#2563eb', ['brand-500']);
  assert.strictEqual(r.count, 1);
  assert.match(r.text, /500: '#2563eb'/);
  assert.match(r.text, /class="text-brand-500 bg-rose-600"/);
});

test('theme font: quotes, font-family and Tailwind arbitrary font', () => {
  const src = "body{font-family: Inter, sans-serif} fontFamily: { sans: ['Inter'] } <p class=\"font-['Inter']\">";
  const r = replaceFont(src, 'Inter', 'Poppins');
  assert.strictEqual(r.count, 3);
  assert.match(r.text, /font-family: 'Poppins', sans-serif/);
  assert.match(r.text, /\['Poppins'\]/);
  assert.match(r.text, /font-\['Poppins'\]/);
});
