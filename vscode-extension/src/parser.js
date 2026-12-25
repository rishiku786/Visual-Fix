'use strict';
// Lightweight markup scanner for HTML / JSX / TSX / Vue / Svelte / Astro files.
// It does not need to be a perfect parser: it finds opening tags, their
// attributes, the text that sits directly inside them, and their parent tag.

const VOID = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta',
  'param', 'source', 'track', 'wbr',
]);

const ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', copy: '©',
  reg: '®', trade: '™', hellip: '…', mdash: '—', ndash: '–', middot: '·',
  rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', bull: '•', rarr: '→', larr: '←',
  times: '×', euro: '€', pound: '£', yen: '¥', deg: '°',
};

function decodeEntities(s) {
  return s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, code) => {
    if (code[0] === '#') {
      const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : m;
    }
    const v = ENTITIES[code.toLowerCase()];
    return v === undefined ? m : v;
  });
}

function normText(s) {
  return decodeEntities(s || '')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function lineStartsOf(src) {
  const starts = [0];
  for (let i = 0; i < src.length; i++) if (src.charCodeAt(i) === 10) starts.push(i + 1);
  return starts;
}

function lineOf(starts, offset) {
  let lo = 0, hi = starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (starts[mid] <= offset) lo = mid; else hi = mid - 1;
  }
  return lo + 1; // 1-based
}

// Find the index just after the brace that closes the `{` at position i.
function skipBraces(src, i) {
  let depth = 0, q = null;
  for (let j = i; j < src.length; j++) {
    const c = src[j];
    if (q) {
      if (c === '\\') { j++; continue; }
      if (c === q) q = null;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') { q = c; continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return j + 1; }
  }
  return src.length;
}

// Read element text starting at k until the next tag. `{"literal"}` expressions
// are kept, other expressions become a \u0000 placeholder (a wildcard).
function readText(src, k) {
  let out = '';
  let i = k;
  const n = src.length;
  while (i < n && out.length < 600) {
    const c = src[i];
    if (c === '<') break;
    if (c === '{') {
      const end = skipBraces(src, i);
      const inner = src.slice(i + 1, end - 1).trim();
      if (/<[A-Za-z/>]/.test(inner)) {
        // JSX inside an expression ({items.map(...)}, {ok && <b/>}): stop here and
        // let the tag scanner walk into it instead of skipping those tags.
        out += '\u0000';
        return { text: out, end: i + 1 };
      }
      const lit = /^(["'`])([\s\S]*)\1$/.exec(inner);
      if (lit && !lit[2].includes('${')) out += lit[2];
      else if (!/^\/\*[\s\S]*\*\/$/.test(inner)) out += '\u0000';
      i = end;
      continue;
    }
    out += c;
    i++;
  }
  // Fast-forward to the next tag if we stopped because of the length cap.
  while (i < n && src[i] !== '<') i++;
  return { text: out, end: i };
}

function stringLiterals(s) {
  const out = [];
  const re = /(["'`])((?:\\.|(?!\1)[\s\S])*)\1/g;
  let m;
  while ((m = re.exec(s))) out.push(m[2]);
  return out;
}

// Returns [{ valueStart, valueEnd }] (offsets inside attrs) for class attributes.
function classAttrRanges(attrs) {
  const ranges = [];
  const re = /(^|[\s{(,])((?::|v-bind:)?(?:className|class))\s*=\s*/g;
  let m;
  while ((m = re.exec(attrs))) {
    const k = re.lastIndex;
    const c = attrs[k];
    let end;
    if (c === '"' || c === "'" || c === '`') {
      const e = attrs.indexOf(c, k + 1);
      end = e === -1 ? attrs.length : e + 1;
    } else if (c === '{') {
      end = skipBraces(attrs, k);
    } else {
      const sp = attrs.slice(k).search(/[\s>]/);
      end = sp === -1 ? attrs.length : k + sp;
    }
    ranges.push({ valueStart: k, valueEnd: end, quoted: c === '"' || c === "'" || c === '`' });
  }
  return ranges;
}

function extractClasses(attrs) {
  const set = new Set();
  for (const r of classAttrRanges(attrs)) {
    const val = attrs.slice(r.valueStart, r.valueEnd);
    const parts = r.quoted || val.startsWith('{') ? stringLiterals(val) : [val];
    for (const s of parts) {
      for (const t of s.replace(/\$\{[^}]*\}/g, ' ').split(/\s+/)) {
        if (t && /^[\w:\-\[\]#./%!@()'",=]+$/.test(t)) set.add(t);
      }
    }
  }
  return set;
}

function attrValue(attrs, name) {
  const re = new RegExp(
    '(?:^|\\s)' + name.replace(/[-]/g, '\\-') +
    '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|\\{\\s*["\'`]([^"\'`]*)["\'`]\\s*\\})'
  );
  const m = re.exec(attrs);
  if (!m) return null;
  return m[1] ?? m[2] ?? m[3] ?? null;
}

const ATTRS = ['href', 'src', 'alt', 'placeholder', 'aria-label', 'title', 'name', 'type', 'for', 'htmlFor', 'role'];

/**
 * Parse a source file into a list of tags.
 * tag = { tag, attrs, start, end, line, endLine, segments[], parent, classes, id, attrMap }
 */
function parseSource(src) {
  const tags = [];
  const stack = [];
  const n = src.length;
  let i = 0;

  const takeText = (k) => {
    const { text, end } = readText(src, k);
    const top = stack[stack.length - 1];
    if (top && text.trim()) top.segments.push(text);
    return end;
  };

  while (i < n) {
    const lt = src.indexOf('<', i);
    if (lt === -1) break;
    i = lt;

    if (src.startsWith('<!--', i)) {
      const e = src.indexOf('-->', i + 4);
      i = e === -1 ? n : e + 3;
      i = takeText(i);
      continue;
    }

    if (src[i + 1] === '/') {
      const m = /^<\/([A-Za-z][\w.:-]*)?\s*>/.exec(src.slice(i, i + 120));
      if (m) {
        if (m[1]) {
          for (let s = stack.length - 1; s >= 0; s--) {
            if (stack[s].tag === m[1]) { stack[s].closeEnd = i + m[0].length; stack.length = s; break; }
          }
        }
        i += m[0].length;
        i = takeText(i);
        continue;
      }
      i++;
      continue;
    }

    const m = /^<([A-Za-z][\w.:-]*)/.exec(src.slice(i, i + 120));
    const prev = src[i - 1];
    if (!m || (prev && /[\w$\])]/.test(prev))) { i++; continue; }

    // Find the end of the opening tag, respecting quotes and {expressions}.
    let j = i + m[0].length, depth = 0, q = null, ok = false;
    for (; j < n; j++) {
      const c = src[j];
      if (q) {
        if (c === '\\') { j++; continue; }
        if (c === q) q = null;
        continue;
      }
      if (c === '"' || c === "'" || c === '`') { q = c; continue; }
      if (c === '{') { depth++; continue; }
      if (c === '}') { depth--; continue; }
      if (depth <= 0) {
        if (c === '>') { ok = true; break; }
        if (c === '<' || c === ';') break;
      }
    }
    if (!ok) { i++; continue; }

    const name = m[1];
    const lower = name.toLowerCase();
    const selfClosing = src[j - 1] === '/';
    const attrs = src.slice(i + m[0].length, selfClosing ? j - 1 : j);
    const tag = {
      tag: name, attrs, start: i, end: j + 1, segments: [],
      parent: stack[stack.length - 1] || null,
    };
    tags.push(tag);
    i = j + 1;

    tag.selfClosing = selfClosing || (name === lower && VOID.has(lower));
    if (tag.selfClosing) tag.closeEnd = tag.end;
    if (!selfClosing && name === lower && (lower === 'script' || lower === 'style')) {
      const e = src.indexOf('</' + name, i);
      if (e === -1) { i = n; continue; }
      const gt = src.indexOf('>', e);
      tag.closeEnd = gt === -1 ? n : gt + 1;
      i = tag.closeEnd;
      i = takeText(i);
      continue;
    }
    if (!tag.selfClosing) stack.push(tag);
    i = takeText(i);
  }

  const starts = lineStartsOf(src);
  for (const t of tags) {
    t.line = lineOf(starts, t.start);
    t.endLine = lineOf(starts, t.end - 1);
    t.classes = extractClasses(t.attrs);
    t.id = attrValue(t.attrs, 'id');
    t.attrMap = {};
    for (const a of ATTRS) {
      const v = attrValue(t.attrs, a);
      if (v !== null) t.attrMap[a === 'htmlFor' ? 'for' : a] = v;
    }
    t.text = t.segments.join(' ');
    t.textNorm = normText(t.text.replace(/\u0000/g, ' '));
  }
  return { tags, lineStarts: starts };
}

module.exports = {
  parseSource, normText, decodeEntities, lineStartsOf, lineOf,
  classAttrRanges, stringLiterals, skipBraces,
};
