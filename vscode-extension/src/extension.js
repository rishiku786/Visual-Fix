'use strict';
const vscode = require('vscode');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const { createServer, listen } = require('./server');
const { locate, pickBest } = require('./locator');
const { computeEdit, findTag } = require('./applier');
const { planAsset, decodeDataUrl, fontHtmlFile, insertFontLink } = require('./assets');
const { replaceColor, replaceFont } = require('./theme');
const { listFiles } = require('./locator');

let server = null;
let port = null;
let statusItem = null;
let output = null;
let highlight = null;
let ctx = null;

function getToken() {
  let t = ctx.globalState.get('visualFix.token');
  if (!t) {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    t = Array.from(crypto.randomBytes(8), (b) => alphabet[b % alphabet.length]).join('');
    ctx.globalState.update('visualFix.token', t);
  }
  return t;
}

function roots() {
  return (vscode.workspace.workspaceFolders || []).map((f) => f.uri.fsPath);
}

function rootOf(file) {
  const abs = path.resolve(file).toLowerCase();
  return roots().find((r) => abs.startsWith(path.resolve(r).toLowerCase() + path.sep)) || null;
}

function insideWorkspace(file) { return !!rootOf(file); }

function log(line) { output.appendLine(`[${new Date().toLocaleTimeString()}] ${line}`); }

function forbidden(msg) { return Object.assign(new Error(msg), { status: 403 }); }

function summarize(change) {
  const parts = [];
  if (change.text) parts.push(`text "${change.text.from}" → "${change.text.to}"`);
  for (const [p, v] of Object.entries(change.props || {})) parts.push(`${p}: ${v.from} → ${v.to}`);
  for (const [a, v] of Object.entries(change.attrs || {})) parts.push(`${a} → ${v.to || '(removed)'}`);
  const d = change.dom || {};
  if (d.delete) parts.push('delete');
  if (d.duplicate) parts.push('duplicate');
  if (d.move) parts.push(d.move < 0 ? 'move up' : 'move down');
  return parts.join(', ') || 'no changes';
}

function locateAll(descriptor) {
  const all = [];
  for (const root of roots()) for (const c of locate(root, descriptor)) all.push({ ...c, root });
  all.sort((a, b) => b.score - a.score);
  return all;
}

async function revealCandidate(file, line, descriptor) {
  const doc = await vscode.workspace.openTextDocument(file);
  const editor = await vscode.window.showTextDocument(doc, { preview: false, preserveFocus: false });
  let startLine = line - 1, endLine = line - 1;
  const tag = descriptor ? findTag(doc.getText(), line, descriptor) : null;
  if (tag) { startLine = tag.line - 1; endLine = tag.endLine - 1; }
  endLine = Math.min(endLine, doc.lineCount - 1);
  startLine = Math.min(startLine, endLine);
  const range = new vscode.Range(startLine, 0, endLine, doc.lineAt(endLine).text.length);
  editor.selection = new vscode.Selection(range.start, range.start);
  editor.revealRange(range, vscode.TextEditorRevealType.InCenter);
  editor.setDecorations(highlight, [range]);
}

// Save touched files a moment after answering, so the browser gets the reply
// before a live-reloading dev server refreshes the page.
function scheduleSave(files) {
  if (!vscode.workspace.getConfiguration('visualFix').get('saveAfterApply', true)) return;
  const list = [...files];
  setTimeout(async () => {
    for (const f of list) {
      const doc = vscode.workspace.textDocuments.find((d) => d.uri.fsPath.toLowerCase() === f.toLowerCase());
      if (doc && doc.isDirty) await doc.save();
    }
  }, 500);
}

async function applyChange({ file, line, descriptor, change, kind }, touched) {
  if (!insideWorkspace(file)) throw forbidden('File is outside the open workspace');
  const root = rootOf(file);
  change = JSON.parse(JSON.stringify(change || {}));
  const extra = [];

  // New image: save it into the project first, then point src at it.
  if (change.asset && change.asset.dataUrl) {
    const buf = decodeDataUrl(change.asset.dataUrl);
    if (buf) {
      const plan = planAsset(root, file, change.asset.name);
      fs.mkdirSync(plan.dir, { recursive: true });
      fs.writeFileSync(plan.absPath, buf);
      change.attrs = { ...(change.attrs || {}), src: { from: (change.attrs && change.attrs.src && change.attrs.src.from) || null, to: plan.src } };
      extra.push(`saved image as ${vscode.workspace.asRelativePath(plan.absPath)}`);
      log(`Saved image ${plan.absPath}`);
    }
  }

  // Images inside newly added elements/sections: save each and put its path in the markup.
  for (const a of change.assets || []) {
    const buf = decodeDataUrl(a.dataUrl);
    if (!buf) continue;
    const plan = planAsset(root, file, a.name);
    fs.mkdirSync(plan.dir, { recursive: true });
    fs.writeFileSync(plan.absPath, buf);
    for (const k of ['html', 'jsx']) if (change.insert && change.insert[k]) change.insert[k] = change.insert[k].split(a.token).join(plan.src);
    extra.push(`saved image as ${vscode.workspace.asRelativePath(plan.absPath)}`);
  }

  const doc = await vscode.workspace.openTextDocument(file);
  const result = computeEdit(doc.getText(), file, line, descriptor || {}, change, kind);
  if (result.edit) {
    const we = new vscode.WorkspaceEdit();
    we.replace(doc.uri, new vscode.Range(doc.positionAt(result.edit.start), doc.positionAt(result.edit.end)), result.edit.newText);
    if (!(await vscode.workspace.applyEdit(we))) throw new Error('VS Code refused the edit');
    touched.add(file);
  }

  // Google Font: add its <link> to the page's HTML once.
  if (change.fontLink) {
    const html = fontHtmlFile(root, file);
    if (html) {
      const hdoc = await vscode.workspace.openTextDocument(html);
      const next = insertFontLink(hdoc.getText(), change.fontLink);
      if (next !== null) {
        const we = new vscode.WorkspaceEdit();
        we.replace(hdoc.uri, new vscode.Range(hdoc.positionAt(0), hdoc.positionAt(hdoc.getText().length)), next);
        await vscode.workspace.applyEdit(we);
        touched.add(html);
        extra.push(`added the font link to ${vscode.workspace.asRelativePath(html)}`);
      }
    } else result.manual.push(`Add this to your page's <head>: <link rel="stylesheet" href="${change.fontLink}">`);
  }

  const applied = [...result.applied, ...extra];
  const rel = vscode.workspace.asRelativePath(file);
  if (applied.length) log(`Applied in ${rel}:${line} → ${applied.join('; ')}`);
  if (result.manual.length) log(`Change by hand in ${rel}:${line} → ${result.manual.join('; ')}`);
  return { applied, manual: result.manual, file, relPath: rel, line };
}

// Site-wide theme: replace a colour or a font in every project file.
async function applyTheme(theme, touched) {
  const applied = [], manual = [];
  let total = 0, files = 0;
  for (const root of roots()) {
    const { markup, styles } = listFiles(root);
    for (const file of [...styles, ...markup]) {
      let text;
      const open = vscode.workspace.textDocuments.find((d) => d.uri.fsPath.toLowerCase() === file.toLowerCase());
      try { text = open ? open.getText() : fs.readFileSync(file, 'utf8'); } catch { continue; }
      if (text.length > 1024 * 1024) continue;
      const r = theme.type === 'font' ? replaceFont(text, theme.from, theme.to) : replaceColor(text, theme.from, theme.to, theme.tokens || []);
      if (!r.count) continue;
      const doc = open || await vscode.workspace.openTextDocument(file);
      const we = new vscode.WorkspaceEdit();
      we.replace(doc.uri, new vscode.Range(doc.positionAt(0), doc.positionAt(doc.getText().length)), r.text);
      await vscode.workspace.applyEdit(we);
      touched.add(file);
      total += r.count; files++;
    }
    if (theme.type === 'font' && theme.link) {
      const html = fontHtmlFile(root, path.join(root, 'index.html'));
      if (html) {
        const hdoc = await vscode.workspace.openTextDocument(html);
        const next = insertFontLink(hdoc.getText(), theme.link);
        if (next !== null) {
          const we = new vscode.WorkspaceEdit();
          we.replace(hdoc.uri, new vscode.Range(hdoc.positionAt(0), hdoc.positionAt(hdoc.getText().length)), next);
          await vscode.workspace.applyEdit(we);
          touched.add(html);
          applied.push(`added the ${theme.to} font link`);
        }
      }
    }
  }
  if (total) applied.unshift(`changed ${theme.from} → ${theme.to} in ${total} place${total > 1 ? 's' : ''} across ${files} file${files > 1 ? 's' : ''}`);
  else manual.push(theme.type === 'font'
    ? `The font "${theme.from}" is not written in your files (it may be the browser's default). Set "${theme.to}" on the body in your CSS.`
    : `The colour ${theme.from} is not written in your files (it may come from a Tailwind built-in colour). Use the prompt for AI to change it.`);
  log(`Theme ${theme.type}: ${theme.from} → ${theme.to}: ${total} replacement(s)`);
  return { applied, manual, relPath: files ? `${files} file${files > 1 ? 's' : ''}` : '', line: 0 };
}

const routes = {
  'GET /ping': async () => ({
    ok: true,
    editor: vscode.env.appName,
    workspace: vscode.workspace.name || '(no folder open)',
    folders: roots(),
    port,
  }),

  'POST /locate': async ({ descriptor }) => {
    if (!descriptor) throw Object.assign(new Error('descriptor missing'), { status: 400 });
    const all = locateAll(descriptor);
    log(`Locate <${descriptor.tag}> "${(descriptor.text || '').slice(0, 40)}" → ${all.length} match(es)` +
      (all[0] ? `, best ${all[0].relPath}:${all[0].line} (${all[0].score})` : ''));
    return { candidates: all.slice(0, 10) };
  },

  'POST /open': async ({ file, line, descriptor }) => {
    if (!file || !insideWorkspace(file)) throw forbidden('File is outside the open workspace');
    await revealCandidate(file, line, descriptor);
    return { ok: true };
  },

  // Apply at an explicit place the user picked.
  'POST /apply': async (body) => {
    const touched = new Set();
    const r = await applyChange(body, touched);
    scheduleSave(touched);
    revealCandidate(body.file, body.line, body.descriptor).catch(() => {});
    return r;
  },

  // Find the best place for each change and apply them all.
  'POST /applyMany': async ({ items }) => {
    const touched = new Set();
    const results = [];
    let last = null;
    for (const it of items || []) {
      try {
        if (it.change && it.change.theme) { results.push(await applyTheme(it.change.theme, touched)); continue; }
        const cands = locateAll(it.descriptor || {});
        const best = pickBest(cands, it.change);
        if (!best) {
          results.push(cands.length ? { unsure: true, candidates: cands.slice(0, 6) } : { notFound: true });
          continue;
        }
        const r = await applyChange({ file: best.file, line: best.line, kind: best.kind, descriptor: it.descriptor, change: it.change }, touched);
        results.push(r);
        last = { file: best.file, line: best.line, descriptor: it.descriptor };
      } catch (e) {
        results.push({ error: e.message });
      }
    }
    scheduleSave(touched);
    if (last) revealCandidate(last.file, last.line, last.descriptor).catch(() => {});
    const n = results.filter((r) => r.applied && r.applied.length).length;
    if (n) vscode.window.setStatusBarMessage(`$(check) Visual Fix applied ${n} change${n > 1 ? 's' : ''}`, 5000);
    return { results };
  },
};

async function start() {
  const base = vscode.workspace.getConfiguration('visualFix').get('port', 5179);
  server = createServer({ getToken, routes });
  try {
    port = await listen(server, base, 10);
    log(`Listening on http://127.0.0.1:${port} for workspace "${vscode.workspace.name || '-'}"`);
    statusItem.text = '$(eye) Visual Fix';
    statusItem.tooltip = `Visual Fix is ready on port ${port}.\nClick to copy the pairing code for the Chrome extension.`;
  } catch (e) {
    statusItem.text = '$(warning) Visual Fix';
    statusItem.tooltip = `Visual Fix could not start: ${e.message}`;
    log(`Could not start server: ${e.message}`);
  }
  statusItem.show();
}

function stop() {
  if (server) { server.close(); server = null; port = null; }
}

function activate(context) {
  ctx = context;
  // Search unsaved editor text first, so "Fix all" sees its own earlier edits.
  require('./locator').setReader((file) => {
    const d = vscode.workspace.textDocuments.find((x) => x.uri.fsPath.toLowerCase() === file.toLowerCase());
    return d && d.isDirty ? d.getText() : null;
  });
  output = vscode.window.createOutputChannel('Visual Fix');
  highlight = vscode.window.createTextEditorDecorationType({
    backgroundColor: new vscode.ThemeColor('editor.findMatchHighlightBackground'),
    isWholeLine: true,
    overviewRulerColor: new vscode.ThemeColor('editorOverviewRuler.findMatchForeground'),
    overviewRulerLane: vscode.OverviewRulerLane.Center,
  });
  statusItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusItem.command = 'visualFix.copyPairingCode';

  context.subscriptions.push(
    output, highlight, statusItem,
    vscode.commands.registerCommand('visualFix.copyPairingCode', async () => {
      await vscode.env.clipboard.writeText(getToken());
      vscode.window.showInformationMessage(`Visual Fix pairing code copied: ${getToken()}. Paste it into the Chrome extension popup.`);
    }),
    vscode.commands.registerCommand('visualFix.resetPairingCode', async () => {
      await ctx.globalState.update('visualFix.token', undefined);
      await vscode.env.clipboard.writeText(getToken());
      vscode.window.showInformationMessage(`New Visual Fix pairing code copied: ${getToken()}`);
    }),
    vscode.commands.registerCommand('visualFix.showLog', () => output.show(true)),
    vscode.commands.registerCommand('visualFix.restart', async () => { stop(); await start(); }),
    vscode.window.onDidChangeActiveTextEditor(() => {
      for (const e of vscode.window.visibleTextEditors) e.setDecorations(highlight, []);
    }),
    { dispose: stop },
  );
  start();
}

function deactivate() { stop(); }

module.exports = { activate, deactivate, summarize };
