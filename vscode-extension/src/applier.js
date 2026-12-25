'use strict';
// Turns a visual change into a source edit:
//   Tailwind class swaps, text, attributes (href/src/alt/target), delete,
//   duplicate and move. Plain CSS property changes are reported as "manual".
const { parseSource, classAttrRanges, skipBraces, normText } = require('./parser');
const { scoreTag } = require('./locator');

function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
const tokenRe = (t) => new RegExp('(^|[\\s"\'`{])' + escapeRe(t) + '(?=$|[\\s"\'`}])');

function findTag(src, line, descriptor) {
  const { tags } = parseSource(src);
  const onLine = tags.filter((t) => t.line <= line && t.endLine >= line);
  const pool = onLine.length ? onLine : tags.filter((t) => Math.abs(t.line - line) <= 3);
  if (!pool.length) return null;
  const ctx = {
    domText: normText(descriptor.text || ''),
    domClasses: (descriptor.classes || []).filter((c) => !c.startsWith('vf-')),
  };
  let best = null, bestScore = -Infinity;
  for (const t of pool) {
    const { score } = scoreTag(t, descriptor, ctx);
    if (score > bestScore) { best = t; bestScore = score; }
  }
  return best;
}

function isJsxFile(file, src) {
  return /\.(jsx|tsx|js|ts|mdx)$/i.test(file) || /className=/.test(src);
}

// Smallest single edit that turns a into b.
function minimalEdit(a, b) {
  let p = 0;
  const max = Math.min(a.length, b.length);
  while (p < max && a[p] === b[p]) p++;
  let s = 0;
  while (s < max - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s++;
  return { start: p, end: a.length - s, newText: b.slice(p, b.length - s) };
}

// ----- classes --------------------------------------------------------------
function replaceClass(open, from, to) {
  const re = tokenRe(from);
  if (!re.test(open)) return null;
  return open.replace(re, (m, pre) => pre + to);
}

function removeClass(open, cls) {
  const re = new RegExp('(\\s)' + escapeRe(cls) + '(?=[\\s"\'`}])|(["\'`])' + escapeRe(cls) + '\\s?(?=[\\s"\'`}])');
  if (!re.test(open)) return null;
  return open.replace(re, (m, sp, q) => (q ? q : ''));
}

function addClass(open, cls, jsx, tagName) {
  const attrStart = 1 + tagName.length;
  const attrs = open.slice(attrStart);
  for (const r of classAttrRanges(attrs)) {
    const val = attrs.slice(r.valueStart, r.valueEnd);
    if (r.quoted) {
      const closeAt = attrStart + r.valueEnd - 1;
      const inner = open.slice(attrStart + r.valueStart + 1, closeAt);
      return open.slice(0, closeAt) + (inner.trim() ? ' ' : '') + cls + open.slice(closeAt);
    }
    if (val.startsWith('{')) {
      const m = /(["'`])((?:\\.|(?!\1)[\s\S])*)\1/.exec(val);
      if (m) {
        const closeAt = attrStart + r.valueStart + m.index + m[0].length - 1;
        return open.slice(0, closeAt) + (m[2].trim() ? ' ' : '') + cls + open.slice(closeAt);
      }
    }
  }
  return open.slice(0, attrStart) + ` ${jsx ? 'className' : 'class'}="${cls}"` + open.slice(attrStart);
}

// ----- attributes -------------------------------------------------------------
function attrNameRe(name) {
  return new RegExp('(\\s)' + escapeRe(name) + '(\\s*=\\s*)(?:"[^"]*"|\'[^\']*\'|\\{\\s*(["\'`])[^"\'`]*\\3\\s*\\})');
}

function setAttr(open, tagName, name, value) {
  const enc = String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  const re = attrNameRe(name);
  if (re.test(open)) return open.replace(re, (m, sp, eq) => `${sp}${name}${eq}"${enc}"`);
  if (new RegExp('\\s' + escapeRe(name) + '\\s*=\\s*\\{').test(open)) return null; // dynamic value, e.g. src={logo}
  const close = open.endsWith('/>') ? open.length - 2 : open.length - 1;
  const before = open.slice(0, close).replace(/\s+$/, '');
  return before + ` ${name}="${enc}"` + (open.endsWith('/>') ? ' ' : '') + open.slice(close);
}

function removeAttr(open, name) {
  const re = new RegExp('\\s' + escapeRe(name) + '(?:\\s*=\\s*(?:"[^"]*"|\'[^\']*\'|\\{[^}]*\\}))?(?=[\\s/>])');
  if (!re.test(open)) return open;
  return open.replace(re, '');
}

// ----- text -----------------------------------------------------------------
function encodeForMarkup(text, jsx) {
  if (jsx && /[{}<>]/.test(text)) return `{${JSON.stringify(text)}}`;
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function replaceTextIn(body, from, to, jsx) {
  const variants = [from, from.replace(/&/g, '&amp;'), from.replace(/'/g, '&apos;'), from.replace(/'/g, '&#39;')];
  for (const v of variants) {
    const idx = body.indexOf(v);
    if (idx !== -1) return body.slice(0, idx) + encodeForMarkup(to, jsx) + body.slice(idx + v.length);
  }
  const words = from.trim().split(/\s+/).map(escapeRe);
  if (!words.length || !words[0]) return null;
  const m = new RegExp(words.join('(?:\\s|&nbsp;)+')).exec(body);
  if (m) return body.slice(0, m.index) + encodeForMarkup(to, jsx) + body.slice(m.index + m[0].length);
  return null;
}

function replaceTextInLine(src, line, from, to) {
  const starts = [0];
  for (let i = 0; i < src.length; i++) if (src[i] === '\n') starts.push(i + 1);
  const s = starts[line - 1] ?? 0;
  const e = starts[line] ?? src.length;
  const seg = src.slice(s, e);
  const idx = seg.indexOf(from);
  if (idx === -1) return null;
  const quote = seg[idx - 1];
  let enc = to.replace(/\\/g, '\\\\');
  if (quote === '"' || quote === "'" || quote === '`') enc = enc.split(quote).join('\\' + quote);
  return src.slice(0, s + idx) + enc + src.slice(s + idx + from.length);
}

// ----- whole elements -------------------------------------------------------
function elementEnd(tag) { return tag.closeEnd || null; }

// Range covering the element, widened to whole lines when it sits on its own lines.
function lineRange(src, start, end) {
  let s = start;
  while (s > 0 && (src[s - 1] === ' ' || src[s - 1] === '\t')) s--;
  let e = end;
  while (e < src.length && (src[e] === ' ' || src[e] === '\t')) e++;
  const ownLine = (s === 0 || src[s - 1] === '\n') && (e >= src.length || src[e] === '\n' || src[e] === '\r');
  if (!ownLine) return { start, end };
  if (src[e] === '\r') e++;
  if (src[e] === '\n') e++;
  return { start: s, end: e };
}

function indentAt(src, pos) {
  let s = pos;
  while (s > 0 && src[s - 1] !== '\n') s--;
  const m = /^[ \t]*/.exec(src.slice(s, pos));
  return m ? m[0] : '';
}

function tagAt(src, start) {
  return parseSource(src).tags.find((t) => t.start === start) || null;
}

function siblingsOf(src, start) {
  const { tags } = parseSource(src);
  const t = tags.find((x) => x.start === start);
  if (!t) return {};
  const sibs = tags.filter((x) => x.parent === t.parent && elementEnd(x));
  const i = sibs.indexOf(t);
  return { t, prev: sibs[i - 1] || null, next: sibs[i + 1] || null };
}

function swap(src, a, b) {
  // a comes before b; returns new src with b moved in front of a.
  const aEnd = elementEnd(a), bEnd = elementEnd(b);
  return src.slice(0, a.start) + src.slice(b.start, bEnd) + src.slice(aEnd, b.start) + src.slice(a.start, aEnd) + src.slice(bEnd);
}

function moveElement(src, start, steps) {
  let pos = start;
  let moved = 0;
  while (steps !== 0) {
    const { t, prev, next } = siblingsOf(src, pos);
    if (!t || !elementEnd(t)) break;
    if (steps < 0) {
      if (!prev) break;
      src = swap(src, prev, t);
      pos = prev.start;
      steps++;
    } else {
      if (!next) break;
      const bLen = elementEnd(next) - next.start;
      const gap = next.start - elementEnd(t);
      src = swap(src, t, next);
      pos = t.start + bLen + gap;
      steps--;
    }
    moved++;
  }
  return { src, moved };
}

// ----- structure: insert / group / unwrap / move to ---------------------------
function reindent(block, indent) {
  return block.split('\n').map((l) => (l.trim() ? indent + l : '')).join('\n');
}
function lineStart(src, pos) { let s = pos; while (s > 0 && src[s - 1] !== '\n') s--; return s; }
function aloneOnLine(src, start, end) {
  const before = src.slice(lineStart(src, start), start);
  let e = end; while (e < src.length && (src[e] === ' ' || src[e] === '\t')) e++;
  return !before.trim() && (e >= src.length || src[e] === '\n' || src[e] === '\r');
}
function childIndent(src, tag) {
  const m = /\n([ \t]*)<[A-Za-z]/.exec(src.slice(tag.end, elementEnd(tag) || tag.end + 400));
  return m ? m[1] : indentAt(src, tag.start) + '  ';
}
// Insert a block of markup before / after / inside (at the end of) a tag.
function insertAt(src, tag, where, block) {
  const indent = indentAt(src, tag.start);
  const end = elementEnd(tag);
  if (where === 'before') {
    if (aloneOnLine(src, tag.start, end || tag.end)) {
      const s = lineStart(src, tag.start);
      return src.slice(0, s) + reindent(block, indent) + '\n' + src.slice(s);
    }
    return src.slice(0, tag.start) + block.replace(/\n\s*/g, ' ') + ' ' + src.slice(tag.start);
  }
  if (!end) return null;
  if (where === 'inside') {
    const closeStart = src.lastIndexOf('</', end - 1);
    if (closeStart < tag.end) return null;
    const ci = childIndent(src, tag);
    if (!src.slice(lineStart(src, closeStart), closeStart).trim()) {
      const s = lineStart(src, closeStart);
      return src.slice(0, s) + reindent(block, ci) + '\n' + src.slice(s);
    }
    return src.slice(0, closeStart) + '\n' + reindent(block, ci) + '\n' + indent + src.slice(closeStart);
  }
  // after
  let e = end;
  while (e < src.length && (src[e] === ' ' || src[e] === '\t')) e++;
  if (e >= src.length || src[e] === '\n' || src[e] === '\r') return src.slice(0, end) + '\n' + reindent(block, indent) + src.slice(end);
  return src.slice(0, end) + ' ' + block.replace(/\n\s*/g, ' ') + src.slice(end);
}

function bestTagFor(src, descriptor, notInside) {
  const { tags } = parseSource(src);
  const ctx = { domText: normText(descriptor.text || ''), domClasses: (descriptor.classes || []).filter((c) => !c.startsWith('vf-')) };
  let best = null, bestScore = 29;
  for (const t of tags) {
    if (notInside && t.start >= notInside[0] && t.start < notInside[1]) continue;
    const { score, reasons } = scoreTag(t, descriptor, ctx);
    if (score > bestScore && reasons.some((r) => r !== 'tag')) { best = t; bestScore = score; }
  }
  return best;
}

// In JSX, a component's return (...) may hold only one top-level tag. Before adding
// a sibling next to it, wrap it in a fragment: <>...</>. Returns { src, tag }.
function isComponentRoot(src, tag) {
  return !tag.parent && /return\s*\(?\s*$/.test(src.slice(Math.max(0, tag.start - 40), tag.start));
}
function wrapInFragment(src, tag) {
  const end = elementEnd(tag);
  if (!end) return null;
  const indent = indentAt(src, tag.start);
  const piece = src.slice(tag.start, end).split('\n').map((l, i) => (i === 0 ? l : l.trim() ? '  ' + l : l)).join('\n');
  const head = `<>\n${indent}  `;
  const out = src.slice(0, tag.start) + head + piece + `\n${indent}</>` + src.slice(end);
  return { src: out, tag: tagAt(out, tag.start + head.length) };
}

function structureEdit(src, tag, change, jsx, applied, manual, descriptor) {
  // New element(s) or a ready-made section next to / inside this element.
  if (change.insert) {
    const block = (jsx ? change.insert.jsx : change.insert.html) || change.insert.html;
    const where = change.insert.where || 'after';
    if (jsx && where !== 'inside' && isComponentRoot(src, tag)) {
      const w = wrapInFragment(src, tag);
      if (w && w.tag) { src = w.src; tag = w.tag; }
    }
    const out = insertAt(src, tag, where, block);
    if (out === null) { manual.push('Add the new element here (could not find where this element ends).'); return src; }
    applied.push(`added ${change.insert.label || 'new element'} ${change.insert.where || 'after'} this`);
    return out;
  }
  // Wrap this element and the next (count - 1) siblings in a group box.
  if (change.group) {
    const { tags } = parseSource(src);
    const t = tags.find((x) => x.start === tag.start);
    const sibs = tags.filter((x) => x.parent === t.parent && elementEnd(x));
    const i = sibs.indexOf(t);
    const last = sibs[i + (change.group.count || 1) - 1];
    if (i < 0 || !last) { manual.push('Group: could not find all the grouped items next to each other in the code.'); return src; }
    const indent = indentAt(src, t.start);
    const open = (jsx ? change.group.open.jsx : change.group.open.html) || '<div>';
    const s = lineStart(src, t.start);
    let e = elementEnd(last);
    while (e < src.length && (src[e] === ' ' || src[e] === '\t')) e++;
    if (src[e] === '\r') e++;
    if (src[e] === '\n') e++;
    const inner = src.slice(s, e).replace(/\s+$/, '').split('\n').map((l) => (l.trim() ? '  ' + l : l)).join('\n');
    applied.push(`grouped ${change.group.count} items`);
    const out = src.slice(0, s) + indent + open + '\n' + inner + '\n' + indent + '</div>\n' + src.slice(e);
    // The new group was dragged somewhere else on the page: move the box too.
    if (change.group.moveTo && change.group.moveTo.target) {
      const box = tagAt(out, s + indent.length);
      return box ? moveTag(out, box, change.group.moveTo, applied, manual) : out;
    }
    return out;
  }
  const dom = change.dom || {};
  // Remove a wrapper but keep what is inside it.
  if (dom.unwrap) {
    const end = elementEnd(tag);
    const closeStart = end ? src.lastIndexOf('</', end - 1) : -1;
    if (!end || closeStart < tag.end || tag.selfClosing) { manual.push('Ungroup: remove this box but keep what is inside it.'); return src; }
    const cut = (s, a, b) => { const r = aloneOnLine(s, a, b) ? lineRange(s, a, b) : { start: a, end: b }; return s.slice(0, r.start) + s.slice(r.end); };
    let out = cut(src, closeStart, end);
    out = cut(out, tag.start, tag.end);
    applied.push('ungrouped (kept the contents)');
    return out;
  }
  // Drag & drop: move this element next to / into another element.
  if (dom.moveTo && dom.moveTo.target) return moveTag(src, tag, dom.moveTo, applied, manual);
  void descriptor;
  return src;
}

function moveTag(src, tag, moveTo, applied, manual) {
  const end = elementEnd(tag);
  if (!end) { manual.push('Move: could not find where this element ends.'); return src; }
  const piece = src.slice(tag.start, end);
  const r = lineRange(src, tag.start, end);
  const without = src.slice(0, r.start) + src.slice(r.end);
  const target = bestTagFor(without, moveTo.target);
  if (!target) { manual.push(`Move: put this element ${moveTo.where} the element it was dropped on (that one is in another file or could not be found).`); return src; }
  const ind = indentAt(src, tag.start);
  const out = insertAt(without, target, moveTo.where || 'after', piece.split('\n').map((l, k) => (k && l.startsWith(ind) ? l.slice(ind.length) : l)).join('\n'));
  if (out === null) { manual.push('Move: could not place it in the code.'); return src; }
  applied.push(`moved ${moveTo.where} the drop target`);
  return out;
}

/**
 * change = { tailwind:[{from,to,prop}], text:{from,to}, props:{}, attrs:{name:{from,to}},
 *            dom:{delete, duplicate, move, listItem, unwrap, moveTo}, insert, group }
 * returns { edit:{start,end,newText}|null, applied:[], manual:[] }
 */
function computeEdit(src, file, line, descriptor, change, kind) {
  const applied = [], manual = [];
  const jsx = isJsxFile(file, src);
  change = change || {};
  const dom = change.dom || {};

  if (kind !== 'data' && (change.insert || change.group || dom.unwrap || (dom.moveTo && dom.moveTo.target))) {
    const t = findTag(src, line, descriptor || {});
    if (!t) return { edit: null, applied, manual: ['Could not find the element on this line any more. Search again.'] };
    const out = structureEdit(src, t, change, jsx, applied, manual, descriptor);
    return { edit: out === src ? null : minimalEdit(src, out), applied, manual };
  }

  if (kind === 'data') {
    let out = src;
    if (change.text) {
      const next = replaceTextInLine(src, line, change.text.from, change.text.to);
      const lineSrc = src.split('\n')[line - 1] || '';
      if (next !== null) { out = next; applied.push(`text "${change.text.from}" → "${change.text.to}"`); }
      else if (lineSrc.includes(change.text.to)) applied.push('text (already there)');
      else manual.push(`Text "${change.text.from}" → "${change.text.to}"`);
    }
    for (const [p, v] of Object.entries(change.props || {})) manual.push(`${p}: ${v.from} → ${v.to}`);
    for (const [a, v] of Object.entries(change.attrs || {})) manual.push(`${a}: ${v.from || ''} → ${v.to || ''}`);
    return { edit: out === src ? null : minimalEdit(src, out), applied, manual };
  }

  const tag = findTag(src, line, descriptor || {});
  if (!tag) return { edit: null, applied, manual: ['Could not find the element on this line any more. Search again.'] };

  // Delete wins over everything else.
  if (dom.delete) {
    // The outermost element of a component's return (...) can't be removed in place.
    if (jsx && !tag.parent && /return\s*\(?\s*$/.test(src.slice(Math.max(0, tag.start - 40), tag.start))) {
      const comp = descriptor && descriptor.components && descriptor.components[0];
      return { edit: null, applied, manual: [comp
        ? `This is the whole <${comp}> component. Delete <${comp} /> where it is used (for example in App.jsx).`
        : 'This is a whole component. Delete it where the component is used.'] };
    }
    if (!elementEnd(tag)) return { edit: null, applied, manual: ['Delete this element (could not find where it ends)'] };
    const r = lineRange(src, tag.start, elementEnd(tag));
    applied.push('deleted the element');
    return { edit: minimalEdit(src, src.slice(0, r.start) + src.slice(r.end)), applied, manual };
  }

  // 1. Opening tag: classes and attributes.
  let open = src.slice(tag.start, tag.end);
  for (const tw of change.tailwind || []) {
    let next = null;
    if (tw.to && tokenRe(tw.to).test(open) && (!tw.from || !tokenRe(tw.from).test(open))) {
      applied.push(`${tw.to} (already there)`);
      continue;
    }
    if (tw.from && tw.to) next = replaceClass(open, tw.from, tw.to) ?? addClass(open, tw.to, jsx, tag.tag);
    else if (tw.to) next = addClass(open, tw.to, jsx, tag.tag);
    else if (tw.from) next = removeClass(open, tw.from);
    if (next !== null) {
      open = next;
      applied.push(tw.from && tw.to ? `${tw.from} → ${tw.to}` : tw.to ? `add ${tw.to}` : `remove ${tw.from}`);
    } else manual.push(`Tailwind: ${tw.from || ''} → ${tw.to || '(remove)'}`);
  }
  for (const [name, v] of Object.entries(change.attrs || {})) {
    if (v.to === null || v.to === undefined || v.to === '') {
      open = removeAttr(open, name);
      applied.push(`removed ${name}`);
      continue;
    }
    const next = setAttr(open, tag.tag, name, v.to);
    if (next !== null) { open = next; applied.push(`${name} → ${v.to}`); }
    else manual.push(`${name}: set it to "${v.to}" (it is set by code here, not plain text)`);
  }

  // 2. Text right after the opening tag.
  let regionEnd = tag.end;
  let body = '';
  if (change.text) {
    let e = tag.end;
    while (e < src.length && src[e] !== '<') {
      if (src[e] === '{') e = skipBraces(src, e); else e++;
    }
    body = src.slice(tag.end, e);
    const nb = replaceTextIn(body, change.text.from, change.text.to, jsx);
    const squash = (s) => normText(s).replace(/\s+/g, ' ');
    if (nb !== null) {
      body = nb;
      regionEnd = e;
      applied.push(`text "${change.text.from}" → "${change.text.to}"`);
    } else if (squash(body).includes(squash(change.text.to))) {
      applied.push('text (already there)');
      body = '';
    } else {
      manual.push(`Text "${change.text.from}" → "${change.text.to}" (the words are not written here, they may come from a variable or prop)`);
      body = '';
    }
  }

  // 3. CSS changes that have no Tailwind class need a manual edit.
  const twProps = new Set((change.tailwind || []).map((t) => t.prop));
  for (const [prop, v] of Object.entries(change.props || {})) {
    if (!twProps.has(prop)) manual.push(`${prop}: ${v.from} → ${v.to}`);
  }

  let out = src.slice(0, tag.start) + open + (regionEnd > tag.end ? body : '') + src.slice(regionEnd);

  // 4. Duplicate / move the whole element.
  if (dom.duplicate) {
    const t = tagAt(out, tag.start);
    if (t && elementEnd(t)) {
      const copy = out.slice(t.start, elementEnd(t));
      const indent = indentAt(out, t.start);
      let ins = '';
      for (let i = 0; i < dom.duplicate; i++) ins += '\n' + indent + copy;
      out = out.slice(0, elementEnd(t)) + ins + out.slice(elementEnd(t));
      applied.push(`duplicated${dom.duplicate > 1 ? ' ×' + dom.duplicate : ''}`);
    } else manual.push('Duplicate this element (could not find where it ends)');
  }
  if (dom.move) {
    if (dom.listItem) {
      manual.push('Reorder: these items come from a list in your code. Change the order of the items in that list.');
    } else {
      const r = moveElement(out, tag.start, dom.move);
      if (r.moved) { out = r.src; applied.push(`moved ${dom.move < 0 ? 'up' : 'down'}${r.moved > 1 ? ' ×' + r.moved : ''}`); }
      if (r.moved < Math.abs(dom.move)) {
        manual.push((descriptor && descriptor.repeatCount > 1)
          ? 'Reorder: these items come from a list in your code. Change the order of the items in that list.'
          : `Move ${dom.move < 0 ? 'up' : 'down'} (could not find the neighbouring element in the code)`);
      }
    }
  }

  if (out === src) return { edit: null, applied, manual };
  return { edit: minimalEdit(src, out), applied, manual };
}

module.exports = { computeEdit, findTag, replaceClass, addClass, removeClass, setAttr, removeAttr, minimalEdit, moveElement };
