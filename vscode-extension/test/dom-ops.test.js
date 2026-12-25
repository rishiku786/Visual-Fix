'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { computeEdit } = require('../src/applier');
const { planAsset, insertFontLink, decodeDataUrl } = require('../src/assets');
const { pickBest } = require('../src/locator');

const run = (src, file, line, d, change, kind) => {
  const r = computeEdit(src, file, line, d, change, kind);
  return { ...r, out: r.edit ? src.slice(0, r.edit.start) + r.edit.newText + src.slice(r.edit.end) : src };
};

const HTML = [
  '<main>',
  '  <h2 class="headline">Title</h2>',
  '  <p class="intro">Intro text</p>',
  '  <a class="cta" href="#contact">Talk to us</a>',
  '  <img src="images/old.png" alt="Old">',
  '</main>',
].join('\n');
const F = 'C:/site/index.html';

test('delete removes the whole line', () => {
  const r = run(HTML, F, 3, { tag: 'p', text: 'Intro text', classes: ['intro'] }, { dom: { delete: true } });
  assert.ok(!r.out.includes('Intro text'));
  assert.strictEqual(r.out.split('\n').length, 5);
});

test('duplicate copies the element below with the same indent', () => {
  const r = run(HTML, F, 3, { tag: 'p', text: 'Intro text', classes: ['intro'] }, { dom: { duplicate: 2 } });
  assert.strictEqual(r.out.match(/<p class="intro">Intro text<\/p>/g).length, 3);
  assert.match(r.out, /\n  <p class="intro">Intro text<\/p>\n  <p class="intro">/);
});

test('move up and down swaps with sibling elements', () => {
  const up = run(HTML, F, 3, { tag: 'p', text: 'Intro text', classes: ['intro'] }, { dom: { move: -1 } });
  assert.ok(up.out.indexOf('Intro text') < up.out.indexOf('Title'));
  const down = run(HTML, F, 2, { tag: 'h2', text: 'Title', classes: ['headline'] }, { dom: { move: 2 } });
  const lines = down.out.split('\n').map((l) => l.trim());
  assert.deepStrictEqual(lines.slice(1, 4), ['<p class="intro">Intro text</p>', '<a class="cta" href="#contact">Talk to us</a>', '<h2 class="headline">Title</h2>']);
});

test('link: change href and add target', () => {
  const r = run(HTML, F, 4, { tag: 'a', text: 'Talk to us', classes: ['cta'], attrs: { href: '#contact' } },
    { attrs: { href: { from: '#contact', to: 'https://wa.me/918750004177' }, target: { from: null, to: '_blank' } } });
  assert.match(r.out, /<a class="cta" href="https:\/\/wa.me\/918750004177" target="_blank">Talk to us<\/a>/);
});

test('image src change on a void <img>', () => {
  const r = run(HTML, F, 5, { tag: 'img', classes: [], attrs: { src: 'images/old.png', alt: 'Old' } },
    { attrs: { src: { from: 'images/old.png', to: 'images/new.png' }, alt: { from: 'Old', to: 'New "photo"' } } });
  assert.match(r.out, /<img src="images\/new.png" alt="New &quot;photo&quot;">/);
});

test('dynamic src={...} is reported, not broken', () => {
  const src = 'export default () => <img src={logo} alt="x" />;';
  const r = run(src, 'C:/site/src/A.jsx', 1, { tag: 'img', attrs: { alt: 'x' } }, { attrs: { src: { from: '/x.png', to: '/images/y.png' } } });
  assert.strictEqual(r.edit, null);
  assert.match(r.manual[0], /src/);
});

test('responsive Tailwind classes are added, and re-applying is harmless', () => {
  const src = '<h1 className="text-5xl font-bold">Hi</h1>';
  const ch = { tailwind: [{ prop: 'font-size', from: 'text-5xl', to: 'text-3xl' }, { prop: 'font-size', from: null, to: 'md:text-5xl' }] };
  const once = run(src, 'C:/a/A.jsx', 1, { tag: 'h1', text: 'Hi', classes: ['text-5xl', 'font-bold'] }, ch);
  assert.match(once.out, /className="text-3xl font-bold md:text-5xl"/);
  const twice = run(once.out, 'C:/a/A.jsx', 1, { tag: 'h1', text: 'Hi', classes: ['text-3xl', 'font-bold', 'md:text-5xl'] }, ch);
  assert.strictEqual(twice.out, once.out);
});

test('list items from .map() are not reordered in code', () => {
  const src = 'const L = () => <ul>{items.map((i) => <li className="card">{i}</li>)}</ul>;';
  const r = run(src, 'C:/a/L.jsx', 1, { tag: 'li', classes: ['card'] }, { dom: { move: 1, listItem: true } });
  assert.strictEqual(r.edit, null);
  assert.match(r.manual[0], /list/);
});

test('deleting a whole component root is refused with guidance', () => {
  const src = 'export default function Footer() {\n  return (\n    <footer className="x">Hi</footer>\n  );\n}\n';
  const r = run(src, 'C:/a/Footer.jsx', 3, { tag: 'footer', text: 'Hi', classes: ['x'], components: ['Footer', 'App'] }, { dom: { delete: true } });
  assert.strictEqual(r.edit, null);
  assert.match(r.manual[0], /Delete <Footer \/> where it is used/);
});

test('asset paths: plain HTML vs React public folder', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vf-'));
  const html = planAsset(tmp, path.join(tmp, 'index.html'), 'My Photo.JPG');
  assert.strictEqual(html.src, 'images/my-photo.jpg');
  const jsx = planAsset(tmp, path.join(tmp, 'src', 'Hero.jsx'), 'hero.png');
  assert.strictEqual(jsx.src, '/images/hero.png');
  fs.mkdirSync(html.dir, { recursive: true });
  fs.writeFileSync(html.absPath, 'x');
  assert.strictEqual(planAsset(tmp, path.join(tmp, 'index.html'), 'my photo.jpg').src, 'images/my-photo-1.jpg');
  assert.strictEqual(decodeDataUrl('data:image/png;base64,aGk=').toString(), 'hi');
});

test('Google font link is inserted once', () => {
  const html = '<html>\n  <head>\n    <title>x</title>\n  </head>\n</html>';
  const url = 'https://fonts.googleapis.com/css2?family=Poppins:wght@400;700&display=swap';
  const out = insertFontLink(html, url);
  assert.match(out, /\n    <link rel="stylesheet" href="https:\/\/fonts.googleapis.com[^"]+">\n  <\/head>/);
  assert.strictEqual(insertFontLink(out, url), null);
});

test('pickBest refuses weak matches and prefers data for text-only edits', () => {
  assert.strictEqual(pickBest([{ kind: 'markup', score: 30, reasons: ['tag'] }], {}), null);
  const cands = [{ kind: 'markup', score: 55, reasons: ['tag', '2 classes'] }, { kind: 'data', score: 45, reasons: ['text in data/string'] }];
  assert.strictEqual(pickBest(cands, { text: { from: 'a', to: 'b' } }).kind, 'data');
  assert.strictEqual(pickBest(cands, { props: { color: {} } }).kind, 'markup');
});
