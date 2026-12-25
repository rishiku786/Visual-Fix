'use strict';
// Where to save a replacement image, and how to add a Google Fonts <link>.
const fs = require('fs');
const path = require('path');

const MARKUP_HTML = /\.(html?|php|ejs|hbs|njk|liquid)$/i;

function safeName(name) {
  const base = String(name || 'image').toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'image';
  return /\.(png|jpe?g|gif|webp|svg|avif)$/.test(base) ? base : base + '.png';
}

function uniquePath(dir, name) {
  let p = path.join(dir, name);
  const ext = path.extname(name);
  const stem = name.slice(0, -ext.length || undefined);
  for (let i = 1; fs.existsSync(p) && i < 1000; i++) p = path.join(dir, `${stem}-${i}${ext}`);
  return p;
}

/**
 * Decide where a new image goes and what to put in src="".
 *  - Plain HTML sites: an images/ folder next to the HTML file → src="images/x.png"
 *  - React/Vue/Next/Vite: public/images → src="/images/x.png"
 */
function planAsset(root, file, name) {
  const fileName = safeName(name);
  if (MARKUP_HTML.test(file)) {
    const dir = path.join(path.dirname(file), 'images');
    const abs = uniquePath(dir, fileName);
    return { dir, absPath: abs, src: path.relative(path.dirname(file), abs).split(path.sep).join('/') };
  }
  const dir = path.join(root, 'public', 'images');
  const abs = uniquePath(dir, fileName);
  return { dir, absPath: abs, src: '/' + path.relative(path.join(root, 'public'), abs).split(path.sep).join('/') };
}

function decodeDataUrl(dataUrl) {
  const m = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(dataUrl || '');
  if (!m) return null;
  return m[2] ? Buffer.from(m[3], 'base64') : Buffer.from(decodeURIComponent(m[3]), 'utf8');
}

// Which HTML file should receive a <link> for a Google Font.
function fontHtmlFile(root, file) {
  if (/\.html?$/i.test(file)) return file;
  const idx = path.join(root, 'index.html');
  return fs.existsSync(idx) ? idx : null;
}

function insertFontLink(html, url) {
  const fam = /family=([^:&]+)/.exec(url);
  if (fam && html.includes('family=' + fam[1])) return null; // already linked
  const at = html.search(/<\/head>/i);
  if (at === -1) return null;
  let s = at;
  while (s > 0 && html[s - 1] !== '\n') s--;
  const indent = /^[ \t]*/.exec(html.slice(s, at))[0] + '  ';
  const tag = `${indent}<link rel="stylesheet" href="${url}">\n`;
  return html.slice(0, s) + tag + html.slice(s);
}

module.exports = { planAsset, decodeDataUrl, fontHtmlFile, insertFontLink, safeName };
