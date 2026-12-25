'use strict';
// Finds where an element seen in the browser lives in the project's source code.
const fs = require('fs');
const path = require('path');
const { parseSource, normText, lineStartsOf, lineOf } = require('./parser');

const MARKUP_EXTS = new Set([
  '.html', '.htm', '.jsx', '.tsx', '.js', '.ts', '.mjs', '.vue', '.svelte', '.astro',
  '.mdx', '.php', '.ejs', '.hbs', '.erb', '.njk', '.liquid',
]);
const STYLE_EXTS = new Set(['.css', '.scss', '.sass', '.less']);
const IGNORE_DIRS = new Set([
  'node_modules', 'dist', 'build', 'out', 'coverage', 'vendor', 'public/build',
  '__pycache__', 'target', 'bin', 'obj',
]);
const MAX_FILES = 8000;
const MAX_BYTES = 1024 * 1024;

const cache = new Map(); // file -> { mtimeMs, src, parsed }

// The editor can supply the current (possibly unsaved) text of a file, so a batch
// of fixes always searches the latest version, not the copy on disk.
let readOverride = null;
function setReader(fn) { readOverride = fn; }

function listFiles(root) {
  const markup = [], styles = [];
  const stack = [root];
  while (stack.length && markup.length + styles.length < MAX_FILES) {
    const dir = stack.pop();
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { continue; }
    for (const e of entries) {
      if (e.name.startsWith('.')) continue;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (!IGNORE_DIRS.has(e.name)) stack.push(full);
        continue;
      }
      if (/\.min\.(js|css)$/i.test(e.name)) continue;
      const ext = path.extname(e.name).toLowerCase();
      if (MARKUP_EXTS.has(ext)) markup.push(full);
      else if (STYLE_EXTS.has(ext)) styles.push(full);
    }
  }
  return { markup, styles };
}

function load(file) {
  if (readOverride) {
    const text = readOverride(file);
    if (typeof text === 'string') {
      const hit = cache.get(file);
      if (hit && hit.src === text) return hit;
      const entry = { mtimeMs: -1, src: text, parsed: null, lineStarts: null };
      cache.set(file, entry);
      return entry;
    }
  }
  let st;
  try { st = fs.statSync(file); } catch { return null; }
  if (st.size > MAX_BYTES) return null;
  const hit = cache.get(file);
  if (hit && hit.mtimeMs === st.mtimeMs) return hit;
  let src;
  try { src = fs.readFileSync(file, 'utf8'); } catch { return null; }
  const entry = { mtimeMs: st.mtimeMs, src, parsed: null, lineStarts: null };
  cache.set(file, entry);
  return entry;
}

function parsed(entry) {
  if (!entry.parsed) entry.parsed = parseSource(entry.src);
  return entry.parsed;
}

function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

// How well does the source text (which may contain {expression} wildcards) match the DOM text?
function textScore(tag, domText) {
  if (!domText) return 0;
  const tt = tag.textNorm;
  const raw = tag.text;
  if (!raw || !raw.trim()) return 0;
  if (tt && tt === domText) return 60;
  if (raw.includes('\u0000')) {
    const pieces = raw.split('\u0000').map((p) => normText(p));
    const literalLen = pieces.join('').length;
    if (literalLen < 2) return 4; // fully dynamic, e.g. {title}
    const re = new RegExp('^' + pieces.map(escapeRe).join('.*?') + '$');
    if (re.test(domText)) return 30 + Math.min(20, literalLen);
  }
  if (tt.length >= 4 && (domText.includes(tt) || tt.includes(domText))) return 25;
  return 0;
}

function classScore(tagClasses, domClasses) {
  if (!domClasses.length || !tagClasses.size) return { score: 0, overlap: 0 };
  let overlap = 0;
  for (const c of domClasses) if (tagClasses.has(c)) overlap++;
  const frac = overlap / Math.max(domClasses.length, tagClasses.size);
  return { score: Math.round(30 * frac) + (frac === 1 ? 5 : 0), overlap };
}

function scoreTag(tag, d, ctx) {
  let score = 0;
  const reasons = [];
  const tagName = d.tag ? d.tag.toLowerCase() : '';
  const isComponent = /^[A-Z]/.test(tag.tag) || tag.tag.includes('.');

  if (tagName && tag.tag.toLowerCase() === tagName) { score += 10; reasons.push('tag'); }
  else if (!isComponent) score -= 12;

  const ts = textScore(tag, ctx.domText);
  if (ts) { score += ts; if (ts >= 25) reasons.push('text'); }

  const cs = classScore(tag.classes, ctx.domClasses);
  if (cs.overlap) { score += cs.score; reasons.push(`${cs.overlap} class${cs.overlap > 1 ? 'es' : ''}`); }

  if (d.id && tag.id === d.id) { score += 40; reasons.push('id'); }

  for (const [k, v] of Object.entries(d.attrs || {})) {
    if (v && tag.attrMap[k] === v) { score += 15; reasons.push(k); }
  }

  const p = d.parents && d.parents[0];
  if (p && tag.parent) {
    const pcs = classScore(tag.parent.classes, (p.classes || []).filter(okClass));
    if (pcs.overlap) score += Math.round(pcs.score / 3);
    if (tag.parent.tag.toLowerCase() === (p.tag || '').toLowerCase()) score += 2;
  }

  if (ctx.componentBonus) score += ctx.componentBonus;
  if (ctx.fileBonus) score += ctx.fileBonus;
  return { score, reasons };
}

function okClass(c) { return c && !c.startsWith('vf-'); }

function componentsDefinedIn(src) {
  const names = new Set();
  const re = /(?:function\s+([A-Z]\w*)|(?:const|let|var)\s+([A-Z]\w*)\s*=|class\s+([A-Z]\w*))/g;
  let m;
  while ((m = re.exec(src))) names.add(m[1] || m[2] || m[3]);
  return names;
}

function rel(root, file) { return path.relative(root, file).split(path.sep).join('/'); }

function lineText(src, starts, line) {
  const s = starts[line - 1];
  const e = line < starts.length ? starts[line] - 1 : src.length;
  return src.slice(s, e).replace(/\r$/, '');
}

function resolveSourceFile(root, fileName) {
  if (!fileName) return null;
  const clean = fileName.replace(/^file:\/\//, '').replace(/[?#].*$/, '');
  const tries = path.isAbsolute(clean) ? [clean] : [path.join(root, clean), path.join(root, clean.replace(/^\/+/, ''))];
  for (const t of tries) {
    const norm = path.resolve(t);
    if (norm.toLowerCase().startsWith(path.resolve(root).toLowerCase()) && fs.existsSync(norm)) return norm;
  }
  return null;
}

/**
 * descriptor = { tag, text, classes[], id, attrs{}, parents[{tag,classes,id}],
 *                components[], source{fileName,lineNumber,columnNumber} }
 * returns candidates sorted best first:
 *   { file, relPath, line, endLine, score, kind: exact|markup|data|css, reasons[], snippet }
 */
function locate(root, d, opts = {}) {
  const limit = opts.limit || 8;
  const { markup, styles } = listFiles(root);
  const domText = normText(d.text || '');
  const domClasses = (d.classes || []).filter(okClass);
  const components = new Set(d.components || []);
  const out = [];

  // 1. Exact location reported by the framework (React <=18, Svelte, our data-vf-src).
  const exactFile = d.source && resolveSourceFile(root, d.source.fileName);
  if (exactFile && d.source.lineNumber) {
    const entry = load(exactFile);
    if (entry) {
      const starts = lineStartsOf(entry.src);
      const line = Math.min(d.source.lineNumber, starts.length);
      out.push({
        file: exactFile, relPath: rel(root, exactFile), line, endLine: line, score: 100,
        kind: 'exact', reasons: ['reported by framework'], snippet: lineText(entry.src, starts, line).trim(),
      });
    }
  }

  // 2. Score every opening tag in every markup file.
  for (const file of markup) {
    const entry = load(file);
    if (!entry || !entry.src.includes('<')) continue;
    const { tags, lineStarts } = parsed(entry);
    if (!tags.length) continue;

    let componentBonus = 0;
    if (components.size) {
      const defined = componentsDefinedIn(entry.src);
      for (const c of components) if (defined.has(c)) { componentBonus = 8; break; }
    }
    const fileBonus = exactFile && !d.source.lineNumber && path.resolve(file) === exactFile ? 30 : 0;
    const ctx = { domText, domClasses, componentBonus, fileBonus };
    const markupLines = new Set();

    for (const t of tags) {
      const { score, reasons } = scoreTag(t, d, ctx);
      if (score < 30 || !reasons.some((r) => r !== 'tag')) continue;
      markupLines.add(t.line);
      out.push({
        file, relPath: rel(root, file), line: t.line, endLine: t.endLine, score,
        kind: 'markup', reasons, snippet: lineText(entry.src, lineStarts, t.line).trim(),
      });
    }

    // 3. The text may live in data (an array/object/translation) rather than markup.
    const rawText = (d.text || '').replace(/\s+/g, ' ').trim();
    if (rawText.length >= 3) {
      let idx = entry.src.indexOf(rawText);
      let guard = 0;
      while (idx !== -1 && guard++ < 5) {
        const line = lineOf(lineStarts, idx);
        // Text written directly between tags (<h1>\n  Text) is markup, already covered above.
        const isMarkupText = /[>}]\s*$/.test(entry.src.slice(Math.max(0, idx - 200), idx));
        if (!markupLines.has(line) && !isMarkupText) {
          const before = entry.src[idx - 1];
          const quoted = before === '"' || before === "'" || before === '`';
          out.push({
            file, relPath: rel(root, file), line, endLine: line,
            score: (quoted ? 45 : 32) + componentBonus, kind: 'data',
            reasons: [quoted ? 'text in data/string' : 'text found'],
            snippet: lineText(entry.src, lineStarts, line).trim(),
          });
        }
        idx = entry.src.indexOf(rawText, idx + rawText.length);
      }
    }
  }

  // 4. Plain CSS rules that style this element's classes or id.
  const selectors = [...domClasses.map((c) => '.' + c), ...(d.id ? ['#' + d.id] : [])]
    .filter((s) => /^[.#][\w-]+$/.test(s));
  if (selectors.length) {
    for (const file of styles) {
      const entry = load(file);
      if (!entry) continue;
      const starts = lineStartsOf(entry.src);
      const re = /([^{};]+)\{/g;
      let m;
      while ((m = re.exec(entry.src))) {
        const sel = m[1].trim();
        if (sel.startsWith('@')) continue;
        let hits = 0;
        for (const s of selectors) {
          if (new RegExp(escapeRe(s) + '(?![\\w-])').test(sel)) hits++;
        }
        if (!hits) continue;
        const line = lineOf(starts, m.index + m[0].indexOf(sel));
        out.push({
          file, relPath: rel(root, file), line, endLine: line, score: 20 + hits * 10,
          kind: 'css', reasons: [`CSS rule ${sel.split(/\s+/).slice(-1)[0]}`],
          snippet: sel.replace(/\s+/g, ' ').slice(0, 120) + ' {',
        });
      }
    }
  }

  // Sort, dedupe by file+line, keep CSS rules but list them after markup.
  out.sort((a, b) => b.score - a.score);
  const seen = new Set();
  const result = [];
  for (const c of out) {
    const key = c.file + ':' + c.line;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(c);
  }
  const code = result.filter((c) => c.kind !== 'css').slice(0, limit);
  const css = result.filter((c) => c.kind === 'css').slice(0, 3);
  return [...code, ...css];
}

// Choose the place to apply a change automatically. Returns null when unsure.
function pickBest(cands, change) {
  const code = (cands || []).filter((c) => c.kind !== 'css');
  if (!code.length) return null;
  const exact = code.find((c) => c.kind === 'exact');
  if (exact) return exact;
  const ch = change || {};
  const dom = ch.dom || {};
  const onlyText = ch.text && !Object.keys(ch.props || {}).length && !Object.keys(ch.attrs || {}).length &&
    !dom.delete && !dom.duplicate && !dom.move;
  const markup = code.find((c) => c.kind === 'markup');
  if (onlyText) {
    const data = code.find((c) => c.kind === 'data');
    if (data && (!markup || !markup.reasons.includes('text'))) return data;
  }
  const best = markup || code[0];
  return best.score >= 40 ? best : null;
}

module.exports = { locate, listFiles, scoreTag, load, parsed, okClass, pickBest, setReader };
