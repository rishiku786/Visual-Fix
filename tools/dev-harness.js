// Test helper (not shipped): runs the editor-side server without VS Code so the
// in-page editor can be tried in any browser. Edits are a DRY RUN: they are kept
// in memory (GET /__preview?file=... shows the result) and never written to disk.
//   node tools/dev-harness.js [projectFolder]
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const { createServer, listen } = require('../vscode-extension/src/server');
const { locate, pickBest, listFiles } = require('../vscode-extension/src/locator');
const { replaceColor, replaceFont } = require('../vscode-extension/src/theme');
const { computeEdit } = require('../vscode-extension/src/applier');
const { planAsset, fontHtmlFile, insertFontLink } = require('../vscode-extension/src/assets');

const root = path.resolve(process.argv[2] || path.join(__dirname, '../sample-site'));
const memory = new Map(); // file -> edited text (dry run)
const read = (f) => (memory.has(f) ? memory.get(f) : fs.readFileSync(f, 'utf8'));
require('../vscode-extension/src/locator').setReader((f) => (memory.has(f) ? memory.get(f) : null));

function applyOne({ file, line, descriptor, change, kind }) {
  change = JSON.parse(JSON.stringify(change || {}));
  const extra = [];
  if (change.asset && change.asset.dataUrl) {
    const plan = planAsset(root, file, change.asset.name);
    change.attrs = { ...(change.attrs || {}), src: { from: null, to: plan.src } };
    extra.push(`(dry run) would save image as ${path.relative(root, plan.absPath)}`);
  }
  for (const a of change.assets || []) {
    const plan = planAsset(root, file, a.name);
    for (const k of ['html', 'jsx']) if (change.insert && change.insert[k]) change.insert[k] = change.insert[k].split(a.token).join(plan.src);
    extra.push(`(dry run) would save image as ${path.relative(root, plan.absPath)}`);
  }
  const src = read(file);
  const r = computeEdit(src, file, line, descriptor || {}, change, kind);
  if (r.edit) memory.set(file, src.slice(0, r.edit.start) + r.edit.newText + src.slice(r.edit.end));
  if (change.fontLink) {
    const html = fontHtmlFile(root, file);
    const next = html && insertFontLink(read(html), change.fontLink);
    if (next) { memory.set(html, next); extra.push('added font link'); }
  }
  const rel = path.relative(root, file).split(path.sep).join('/');
  console.log('apply (dry run)', rel, line, [...r.applied, ...extra], r.manual);
  return { applied: [...r.applied, ...extra], manual: r.manual, file, relPath: rel, line };
}

const server = createServer({
  getToken: () => 'TESTCODE',
  allowAnyOrigin: true,
  routes: {
    'GET /ping': async () => ({ ok: true, editor: 'Test harness', workspace: path.basename(root), folders: [root] }),
    'POST /locate': async ({ descriptor }) => {
      const candidates = locate(root, descriptor).map((c) => ({ ...c, root }));
      console.log('locate', descriptor.tag, JSON.stringify(descriptor.text), '->', candidates.slice(0, 3).map((c) => `${c.relPath}:${c.line}(${c.score})`).join(', '));
      return { candidates };
    },
    'POST /open': async ({ file, line }) => { console.log('open', file, line); return { ok: true }; },
    'POST /apply': async (body) => applyOne(body),
    'POST /applyMany': async ({ items }) => ({
      results: (items || []).map((it) => {
        if (it.change && it.change.theme) {
          const th = it.change.theme;
          let total = 0;
          const { markup, styles } = listFiles(root);
          for (const f of [...styles, ...markup]) {
            const r = th.type === 'font' ? replaceFont(read(f), th.from, th.to) : replaceColor(read(f), th.from, th.to, th.tokens || []);
            if (r.count) { memory.set(f, r.text); total += r.count; }
          }
          console.log('theme (dry run)', th.type, th.from, '->', th.to, total);
          return total ? { applied: [`changed ${th.from} → ${th.to} in ${total} places`], manual: [] } : { applied: [], manual: ['not found in files'] };
        }
        const cands = locate(root, it.descriptor || {});
        const best = pickBest(cands, it.change);
        if (!best) return cands.length ? { unsure: true, candidates: cands.slice(0, 6) } : { notFound: true };
        return applyOne({ file: best.file, line: best.line, kind: best.kind, descriptor: it.descriptor, change: it.change });
      }),
    }),
  },
});
listen(server, 5179, 10).then((port) => console.log(`harness on http://127.0.0.1:${port} for ${root}`));

// Serves the Chrome extension's files (for injection) and the dry-run results.
const extDir = path.join(__dirname, '../chrome-extension');
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  res.setHeader('access-control-allow-origin', '*');
  if (u.pathname === '/__preview') {
    const f = path.join(root, u.searchParams.get('file') || '');
    res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
    return res.end(memory.has(f) ? memory.get(f) : '(unchanged)');
  }
  const name = path.basename(u.pathname);
  const file = path.join(extDir, name);
  if (!name.endsWith('.js') || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': 'text/javascript' });
  res.end(fs.readFileSync(file));
}).listen(5199, '127.0.0.1', () => console.log('extension files on http://127.0.0.1:5199/'));
