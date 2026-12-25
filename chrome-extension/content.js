// Visual Fix v2: Canva-style visual editor for localhost sites.
(() => {
  if (window.__vfContent) return;
  window.__vfContent = true;

  // ------------------------------------------------------------------ frames
  const IS_TOP = window === window.top;
  let DEVICE = null; // 'phone' | 'tablet' when running inside the preview frame
  try { if (!IS_TOP && window.frameElement && window.frameElement.dataset.vfDevice) DEVICE = window.frameElement.dataset.vfDevice; } catch { /* cross-origin */ }
  if (!IS_TOP && !DEVICE) return;

  const TW = window.VFTailwind;
  const KEY = 'vf:changes:' + location.origin + location.pathname;
  const DEVICES = { phone: { w: 390, h: 844, label: 'Phone' }, tablet: { w: 820, h: 1100, label: 'Tablet' } };

  // ------------------------------------------------------------------ icons
  const IC = {
    parent: '<path d="M7 17V7h10"/><path d="M7 7l10 10"/>',
    minus: '<path d="M5 12h14"/>', plus: '<path d="M12 5v14M5 12h14"/>',
    left: '<path d="M4 6h16M4 12h10M4 18h14"/>', center: '<path d="M4 6h16M7 12h10M5 18h14"/>',
    right: '<path d="M4 6h16M10 12h10M6 18h14"/>', justify: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    spacing: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6" rx="1"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    image: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 8"/>',
    more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>',
    desktop: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    tablet: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M11 18h2"/>',
    phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12l5 5 9-10"/>',
    code: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4"/>',
    spark: '<path d="M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>',
    corners: '<path d="M4 10V7a3 3 0 0 1 3-3h3M14 4h3a3 3 0 0 1 3 3v3M20 14v3a3 3 0 0 1-3 3h-3M10 20H7a3 3 0 0 1-3-3v-3"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    chev: '<path d="M6 9l6 6 6-6"/>', chevUp: '<path d="M6 15l6-6 6 6"/>',
    alert: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 4l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3l-8-14a2 2 0 0 0-3.4 0z"/>',
    fill: '<path d="M5 12l7-7 7 7-7 7z"/><path d="M19 15s2 2.5 2 4a2 2 0 0 1-4 0c0-1.5 2-4 2-4z"/>',
    text: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>', globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    reset: '<path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v4h4"/>',
    move: '<path d="M12 3v18M3 12h18"/><path d="M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>',
    layout: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M10 10v10"/>',
    group: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/><path d="M7 15v2a2 2 0 0 0 2 2h2M17 9V7a2 2 0 0 0-2-2h-2"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18c1 0 1.5-.8 1.5-1.5 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.8.7-1.5 1.5-1.5H16a5 5 0 0 0 5-5c0-4.3-4-7.8-9-7.8z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
    similar: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  };
  const icon = (n, s = 16) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || ''}</svg>`;

  // ------------------------------------------------------------------ labels
  const FRIENDLY = {
    h1: 'Heading', h2: 'Heading', h3: 'Heading', h4: 'Heading', h5: 'Heading', h6: 'Heading', p: 'Paragraph',
    a: 'Link', button: 'Button', img: 'Image', span: 'Text', li: 'List item', ul: 'List', ol: 'List', nav: 'Menu',
    section: 'Section', header: 'Header', footer: 'Footer', div: 'Box', input: 'Field', textarea: 'Field', label: 'Label',
    form: 'Form', svg: 'Icon', i: 'Icon', strong: 'Bold text', b: 'Bold text', em: 'Italic text', small: 'Small text',
    main: 'Main area', article: 'Article', figure: 'Figure', video: 'Video', select: 'Dropdown', table: 'Table', picture: 'Image',
  };
  const friendly = (tag) => FRIENDLY[tag] || tag.toUpperCase();
  const SCOPE_LABEL = { all: 'All screens', mobile: 'Phone only', tablet: 'Tablet only', desktop: 'Computer only' };
  const SCOPE_HELP = {
    all: 'Change it everywhere',
    mobile: 'Only phones (narrower than 768px)',
    tablet: 'Only tablets (768–1023px)',
    desktop: 'Only computers (1024px and wider)',
  };
  const SCOPE_ICON = { all: 'globe', mobile: 'phone', tablet: 'tablet', desktop: 'desktop' };
  const WEIGHT_NAME = { 100: 'Thin', 200: 'Extra light', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'Semibold', 700: 'Bold', 800: 'Extra bold', 900: 'Black' };
  const TRACKED = [
    'font-size', 'font-weight', 'font-style', 'text-decoration-line', 'font-family', 'color', 'text-align', 'line-height',
    'letter-spacing', 'background-color', 'border-radius', 'width', 'height', 'opacity', 'display', 'gap',
    'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
  ];
  const SNAP_ATTRS = ['src', 'srcset', 'href', 'alt', 'target', 'rel'];
  const GOOGLE_FONTS = ['Inter', 'Poppins', 'Roboto', 'Open Sans', 'Montserrat', 'Lato', 'Nunito', 'Raleway', 'DM Sans', 'Manrope',
    'Outfit', 'Plus Jakarta Sans', 'Work Sans', 'Rubik', 'Space Grotesk', 'Mukta', 'Hind', 'Noto Sans', 'Playfair Display',
    'Merriweather', 'Lora', 'Libre Baskerville', 'Instrument Serif', 'Oswald', 'Bebas Neue', 'Caveat', 'Pacifico'];
  const SERIF_FONTS = new Set(['Playfair Display', 'Merriweather', 'Lora', 'Libre Baskerville', 'Instrument Serif']);
  const BASIC_FONTS = ['Arial', 'Georgia', 'Verdana', 'Times New Roman', 'system-ui'];
  const BASIC_COLORS = ['#000000', '#ffffff', '#6b7280', '#ef4444', '#f97316', '#f59e0b', '#22c55e', '#14b8a6', '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899'];

  // ------------------------------------------------------------------ state
  const S = {
    active: false, sel: null, hover: null, editing: null, editBefore: '', dragging: null,
    popover: null, sheet: null, // null | 'changes' | 'problems'
    changes: [], hist: [], connected: false, editors: [], badToken: false, hasToken: true,
    palette: [], colorMap: {}, pageFonts: [], problems: [], scope: 'all', deviceOpen: null,
    writeId: null, tipShown: false,
    multi: [], moving: null, addWhere: 'after', siteTw: false, colors: null,
  };
  const changeMap = new WeakMap(); // element -> Map(scope -> change)
  let host, root, els = {};

  // ------------------------------------------------------------------ utils
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const trunc = (s, n) => (s && s.length > n ? s.slice(0, n - 1) + '…' : s || '');
  const px = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? Math.round(n * 10) / 10 : ''; };
  const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const isOurs = (n) => !!host && (n === host || host.contains(n));
  const inUi = (e) => !!host && e.composedPath().includes(host);
  const hex = (v) => TW.toHex(v);
  const isTransparent = (v) => !v || v === 'transparent' || /rgba\(\s*0,\s*0,\s*0,\s*0\s*\)/.test(v);

  function directText(el) {
    let s = '';
    for (const n of el.childNodes) if (n.nodeType === 3) s += n.nodeValue;
    return norm(s);
  }
  function classList(el) {
    return typeof el.className === 'string' ? el.className.split(/\s+/).filter(Boolean) : [...(el.classList || [])];
  }
  function isTextLeaf(el) {
    if (!el || /^(IMG|INPUT|TEXTAREA|SELECT|SVG|VIDEO|IFRAME|BR|HR|PICTURE|CANVAS)$/i.test(el.tagName)) return false;
    return [...el.children].every((c) => c.tagName === 'BR') && norm(el.textContent).length > 0;
  }
  const SYSTEM_FONTS = /^(-apple-system|blinkmacsystemfont|system-ui|ui-sans-serif|ui-serif|ui-monospace|segoe ui|sans-serif|serif|monospace|apple color emoji|segoe ui emoji|segoe ui symbol|noto color emoji)$/i;
  function fontName(cs) {
    const fams = cs.fontFamily.split(',').map((f) => f.replace(/["']/g, '').trim()).filter(Boolean);
    return fams.find((f) => !SYSTEM_FONTS.test(f)) || 'System font';
  }
  function kindOf(el) {
    if (/^(IMG|PICTURE|VIDEO|svg)$/i.test(el.tagName)) return 'image';
    if (isTextLeaf(el)) return 'text';
    return 'box';
  }
  function cssPath(el) {
    if (el.id && document.querySelectorAll('#' + CSS.escape(el.id)).length === 1) return '#' + CSS.escape(el.id);
    const parts = [];
    let cur = el;
    while (cur && cur.nodeType === 1 && cur !== document.body && cur !== document.documentElement) {
      if (cur.id && document.querySelectorAll('#' + CSS.escape(cur.id)).length === 1) { parts.unshift('#' + CSS.escape(cur.id)); return parts.join(' > '); }
      let s = cur.tagName.toLowerCase();
      const p = cur.parentElement;
      if (p) {
        const same = [...p.children].filter((c) => c.tagName === cur.tagName && !c.hasAttribute('data-vf-clone'));
        if (same.length > 1) s += `:nth-of-type(${same.indexOf(cur) + 1})`;
      }
      parts.unshift(s);
      cur = p;
    }
    return 'body > ' + parts.join(' > ');
  }
  function probe(el) {
    try {
      el.setAttribute('data-vf-probe', '');
      document.dispatchEvent(new CustomEvent('vf-probe'));
      const raw = el.getAttribute('data-vf-info');
      return raw ? JSON.parse(raw) : {};
    } catch { return {}; } finally {
      el.removeAttribute('data-vf-probe');
      el.removeAttribute('data-vf-info');
    }
  }
  function describe(el) {
    const info = probe(el);
    const attrs = {};
    for (const a of ['href', 'src', 'alt', 'placeholder', 'aria-label', 'title', 'name', 'type', 'for', 'role']) {
      const v = el.getAttribute(a);
      if (v !== null && v.length < 300 && !v.startsWith('data:')) attrs[a] = v;
    }
    const parents = [];
    let p = el.parentElement;
    while (p && parents.length < 4 && p !== document.body) {
      parents.push({ tag: p.tagName.toLowerCase(), classes: classList(p), id: p.id || undefined });
      p = p.parentElement;
    }
    const cls = classList(el);
    let repeatCount = 1;
    try {
      if (cls.length) repeatCount = document.querySelectorAll(el.tagName.toLowerCase() + cls.map((c) => '.' + CSS.escape(c)).join('')).length;
    } catch { /* ignore */ }
    return {
      tag: el.tagName.toLowerCase(),
      text: directText(el).slice(0, 300),
      fullText: norm(el.innerText).slice(0, 160),
      classes: cls, id: el.id || undefined, attrs, parents,
      components: info.components || [], framework: info.framework || null, source: info.source || null,
      page: location.pathname + location.hash, selector: cssPath(el), repeatCount,
    };
  }
  function bg(msg) {
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(msg, (r) => {
          if (chrome.runtime.lastError) resolve({ error: chrome.runtime.lastError.message });
          else resolve(r || { error: 'No answer from the extension' });
        });
      } catch (e) {
        resolve({ error: /context invalidated/i.test(String(e)) ? 'The extension was updated. Reload this page.' : String(e.message || e) });
      }
    });
  }
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy'); ta.remove(); return ok;
    }
  }
  function scopeOptions() {
    const w = innerWidth;
    if (w < 768) return ['mobile', 'all'];
    if (w < 1024) return ['tablet', 'all'];
    return ['all', 'desktop'];
  }
  function scopeMatches(scope, w = innerWidth) {
    if (scope === 'mobile') return w < 768;
    if (scope === 'tablet') return w >= 768 && w < 1024;
    if (scope === 'desktop') return w >= 1024;
    return true;
  }

  // ------------------------------------------------------------------ change model
  function cloneData(c) {
    const out = {};
    for (const [k, v] of Object.entries(c)) if (!k.startsWith('_')) out[k] = v;
    return JSON.parse(JSON.stringify(out));
  }
  function newChange(el, scope) {
    const cs = getComputedStyle(el);
    const orig = {}, origInline = {};
    for (const p of TRACKED) { orig[p] = cs.getPropertyValue(p); origInline[p] = el.style.getPropertyValue(p); }
    const origAttrs = {};
    for (const a of SNAP_ATTRS) origAttrs[a] = el.getAttribute(a);
    const d = describe(el);
    return {
      id: Math.random().toString(36).slice(2, 10), scope, descriptor: d,
      orig, origInline, origAttrs, origText: isTextLeaf(el) ? el.textContent : null,
      props: {}, text: null, attrs: {}, dom: {}, asset: null, fontLink: null,
      tailwind: [], usesTw: TW.usesTailwind(d.classes), cands: null, result: null, fixed: false,
    };
  }
  function getChange(el, create, scope = S.scope) {
    let m = changeMap.get(el);
    let c = m && m.get(scope);
    if (!c && create) {
      c = newChange(el, scope);
      c._el = el;
      if (!m) { m = new Map(); changeMap.set(el, m); }
      m.set(scope, c);
      S.changes.push(c);
    }
    return c;
  }
  const hasDom = (c) => c.dom && (c.dom.delete || c.dom.duplicate || c.dom.move || c.dom.unwrap || c.dom.moveTo);
  const isEmpty = (c) => !c.kind && !c.text && !Object.keys(c.props).length && !Object.keys(c.attrs).length && !c.asset && !hasDom(c);
  // Elements added with Design mode (not in the code yet) are edited directly.
  const isNew = (el) => !!(el && el.closest && el.closest('[data-vf-new]'));
  const targets = (el) => (el && el === S.sel && S.multi.length > 1 ? S.multi.filter((x) => x.isConnected) : el ? [el] : []);
  function dropIfEmpty(el, c) {
    if (!isEmpty(c)) return;
    S.changes = S.changes.filter((x) => x !== c);
    const m = changeMap.get(el);
    if (m) m.delete(c.scope);
  }
  function recompute(c) {
    c.tailwind = c.usesTw ? TW.suggest(c.descriptor.classes, c.props, { scope: c.scope, width: innerWidth, colorMap: S.colorMap }) : [];
    c.result = null;
    c.fixed = false;
  }
  function restoreInline(el, c, prop) {
    if (c.origInline[prop]) el.style.setProperty(prop, c.origInline[prop]); else el.style.removeProperty(prop);
  }
  function sameValue(prop, a, b) {
    if (/color/.test(prop)) return hex(a) === hex(b);
    return norm(a) === norm(b);
  }
  // Applies to every selected element when several are selected.
  function setProp(el, prop, value, scope) {
    for (const t of targets(el)) setPropOne(t, prop, value, scope);
  }
  function setPropOne(el, prop, value, scope = S.scope) {
    if (isDirect(el)) {
      if (value === '' || value == null) el.style.removeProperty(prop); else el.style.setProperty(prop, value, 'important');
      const ins = newOwner(el);
      if (ins) { ins.result = null; ins.fixed = false; }
      changed();
      return;
    }
    const c = getChange(el, true, scope);
    if (!scopeMatches(scope)) {
      // e.g. "Hide on phone" chosen on a computer: record it, but don't hide it here.
      if (value === '' || value == null) delete c.props[prop];
      else c.props[prop] = { from: c.orig[prop], to: value };
      recompute(c); dropIfEmpty(el, c); changed();
      return;
    }
    if (value === '' || value == null) {
      restoreInline(el, c, prop);
      delete c.props[prop];
    } else {
      el.style.setProperty(prop, value, 'important');
      const now = getComputedStyle(el).getPropertyValue(prop) || value;
      if (sameValue(prop, now, c.orig[prop])) { restoreInline(el, c, prop); delete c.props[prop]; }
      else c.props[prop] = { from: c.orig[prop], to: prop === 'font-family' ? value : now };
    }
    recompute(c);
    dropIfEmpty(el, c);
    changed();
  }
  function setText(el, value) {
    if (isDirect(el)) { const ins = newOwner(el); if (ins) { ins.result = null; ins.fixed = false; } changed(); return; }
    const c = getChange(el, true, 'all');
    if (c.origText === null) return;
    c.text = norm(value) === norm(c.origText) ? null : { from: norm(c.origText), to: norm(value) };
    c.result = null; c.fixed = false;
    dropIfEmpty(el, c);
    changed();
  }
  function setAttr(el, name, value) {
    if (isDirect(el)) {
      if (value === null || value === undefined) el.removeAttribute(name); else el.setAttribute(name, value);
      const ins = newOwner(el); if (ins) { ins.result = null; ins.fixed = false; }
      changed(); return;
    }
    const c = getChange(el, true, 'all');
    const from = c.origAttrs[name] ?? null;
    if (value === null || value === undefined) el.removeAttribute(name); else el.setAttribute(name, value);
    if ((value ?? null) === from) delete c.attrs[name];
    else c.attrs[name] = { from, to: value ?? null };
    c.result = null; c.fixed = false;
    dropIfEmpty(el, c);
    changed();
  }

  // ------------------------------------------------------------------ undo
  function snap(el) {
    const m = changeMap.get(el);
    const entries = m ? [...m.entries()].map(([s, c]) => [s, c, cloneData(c), [...(c._clones || [])]]) : [];
    return {
      el, entries, style: el.getAttribute('style'), text: isTextLeaf(el) ? el.textContent : null,
      attrs: Object.fromEntries(SNAP_ATTRS.map((a) => [a, el.getAttribute(a)])),
      parent: el.parentNode, next: el.nextSibling, t: Date.now(),
    };
  }
  function pushHist(el, key) {
    const last = S.hist[S.hist.length - 1];
    const now = Date.now();
    if (key && last && last.el === el && last.key === key && now - last.t < 1200) { last.t = now; return; }
    const list = targets(el);
    const s = list.length > 1 ? { el, multi: list.map(snap), t: now } : snap(el);
    s.key = key;
    S.hist.push(s);
    if (S.hist.length > 150) S.hist.shift();
  }
  // Undo step for actions that are not a single element's snapshot (add, group, theme).
  function pushCustom(undoFn) { S.hist.push({ custom: undoFn, t: Date.now() }); }
  function undo() {
    const s = S.hist.pop();
    if (!s) { toast('Nothing to undo'); return; }
    if (s.custom) { s.custom(); changed(); renderToolbar(); toast('Undone'); return; }
    for (const one of s.multi || [s]) restoreSnap(one);
    changed();
    if (S.sel) renderToolbar();
    toast('Undone');
  }
  function restoreSnap(s) {
    const el = s.el;
    if (s.style === null) el.removeAttribute('style'); else el.setAttribute('style', s.style);
    if (s.text !== null && isTextLeaf(el)) el.textContent = s.text;
    for (const [a, v] of Object.entries(s.attrs)) { if (v === null) el.removeAttribute(a); else el.setAttribute(a, v); }
    if (s.parent && s.parent.isConnected && (el.parentNode !== s.parent || el.nextSibling !== s.next)) {
      try { s.parent.insertBefore(el, s.next && s.next.parentNode === s.parent ? s.next : null); } catch { /* ignore */ }
    }
    const m = changeMap.get(el) || new Map();
    for (const [scope, c] of [...m.entries()]) {
      if (!s.entries.find((e) => e[1] === c)) {
        (c._clones || []).forEach((x) => x.remove());
        S.changes = S.changes.filter((x) => x !== c);
        m.delete(scope);
      }
    }
    for (const [scope, c, data, clones] of s.entries) {
      (c._clones || []).filter((x) => !clones.includes(x)).forEach((x) => x.remove());
      for (const k of Object.keys(c)) if (!k.startsWith('_')) delete c[k];
      Object.assign(c, data);
      c._clones = clones;
      c._el = el;
      if (!S.changes.includes(c)) S.changes.push(c);
      m.set(scope, c);
    }
    changeMap.set(el, m);
  }

  // ------------------------------------------------------------------ dom actions
  function deleteSel() {
    const el = S.sel;
    if (!el) return;
    if (S.multi.length > 1) { toast('Delete one item at a time, or group them first.'); return; }
    if (isGroupBox(el)) { ungroupSel(); return; }
    if (isNew(el)) {
      const p = el.parentNode, nx = el.nextSibling, owner = newOwner(el);
      const top = owner && owner._nodes.includes(el);
      el.remove();
      if (top) { owner._nodes = owner._nodes.filter((x) => x !== el); if (!owner._nodes.length) S.changes = S.changes.filter((x) => x !== owner); }
      pushCustom(() => { p.insertBefore(el, nx && nx.parentNode === p ? nx : null); if (top) { owner._nodes.push(el); if (!S.changes.includes(owner)) S.changes.push(owner); } });
      select(null); changed(); toast('Removed. Press Ctrl+Z to bring it back.');
      return;
    }
    pushHist(el, null);
    const c = getChange(el, true, 'all');
    c.dom.delete = true;
    c.result = null; c.fixed = false;
    el.style.setProperty('display', 'none', 'important');
    select(null);
    changed();
    toast('Deleted. Press Ctrl+Z to bring it back.');
  }
  function duplicateSel() {
    const el = S.sel;
    if (!el) return;
    if (isGroupBox(el)) { toast('Send the group to code first, then duplicate it.'); return; }
    if (isNew(el)) {
      const clone = el.cloneNode(true);
      el.after(clone);
      const owner = newOwner(el);
      if (owner && owner._nodes.includes(el)) owner._nodes.push(clone);
      pushCustom(() => { clone.remove(); if (owner) owner._nodes = owner._nodes.filter((x) => x !== clone); });
      select(clone); changed(); toast('Copy added.');
      return;
    }
    pushHist(el, null);
    const c = getChange(el, true, 'all');
    c.dom.duplicate = (c.dom.duplicate || 0) + 1;
    c.result = null; c.fixed = false;
    const clone = el.cloneNode(true);
    clone.setAttribute('data-vf-clone', '');
    clone.removeAttribute('id');
    c._clones = c._clones || [];
    (c._clones[c._clones.length - 1] || el).after(clone);
    c._clones.push(clone);
    changed();
    toast('Copy added below. It becomes editable after you fix it in code.');
  }
  function moveSel(dir) {
    const el = S.sel;
    if (!el) return;
    let sib = dir < 0 ? el.previousElementSibling : el.nextElementSibling;
    while (sib && (sib.hasAttribute('data-vf-clone') || isOurs(sib))) sib = dir < 0 ? sib.previousElementSibling : sib.nextElementSibling;
    if (!sib) { toast(dir < 0 ? 'It is already first in its group.' : 'It is already last in its group.'); return; }
    pushHist(el, null);
    if (isDirect(el)) { if (dir < 0) sib.before(el); else sib.after(el); changed(); return; }
    const c = getChange(el, true, 'all');
    if (dir < 0) sib.before(el); else sib.after(el);
    c.dom.move = (c.dom.move || 0) + dir;
    if (!c.dom.move) delete c.dom.move;
    c.result = null; c.fixed = false;
    dropIfEmpty(el, c);
    changed();
  }
  function resetEl(el) {
    const m = changeMap.get(el);
    if (!m || !m.size) { toast('Nothing changed on this element.'); return; }
    pushHist(el, null);
    for (const c of [...m.values()]) revert(c, true);
    changed();
    if (S.sel === el) renderToolbar();
  }

  // ------------------------------------------------------------------ apply / persist / sync
  function applyToEl(el, c) {
    if (scopeMatches(c.scope)) for (const [p, v] of Object.entries(c.props)) el.style.setProperty(p, v.to, 'important');
    if (c.text && isTextLeaf(el)) el.textContent = c.text.to;
    for (const [a, v] of Object.entries(c.attrs)) {
      if (a === 'src' && c.asset) { el.setAttribute('src', c.asset.dataUrl); el.removeAttribute('srcset'); continue; }
      if (v.to === null) el.removeAttribute(a); else el.setAttribute(a, v.to);
    }
    if (c.fontLink) ensureFontLoaded(c.fontLink);
    if (c.dom && c.dom.delete) el.style.setProperty('display', 'none', 'important');
  }
  function unapplyEl(el, c, keepCode) {
    for (const p of Object.keys(c.props)) restoreInline(el, c, p);
    if (keepCode) return;
    if (c.text && c.origText !== null && isTextLeaf(el)) el.textContent = c.origText;
    for (const a of Object.keys(c.attrs)) { const o = c.origAttrs[a]; if (o === null || o === undefined) el.removeAttribute(a); else el.setAttribute(a, o); }
    if (c.asset && c.origAttrs.srcset) el.setAttribute('srcset', c.origAttrs.srcset);
    if (c.dom && c.dom.delete) restoreInline(el, c, 'display');
    (c._clones || []).forEach((x) => x.remove());
    c._clones = [];
  }
  function bindEl(c) {
    if (c.kind === 'insert') return (c._nodes || []).find((n) => n.isConnected) || null;
    if (c.kind === 'group') return c._wrapper && c._wrapper.isConnected ? c._wrapper : null;
    if (c.kind) return null;
    if (c._el && c._el.isConnected) return c._el;
    let el = null;
    try { el = document.querySelector(c.descriptor.selector); } catch { /* bad selector */ }
    if (!el || el.tagName.toLowerCase() !== c.descriptor.tag) return null;
    c._el = el;
    let m = changeMap.get(el);
    if (!m) { m = new Map(); changeMap.set(el, m); }
    m.set(c.scope, c);
    return el;
  }
  function revert(c, silent) {
    if (c.kind) {
      revertKind(c);
      S.changes = S.changes.filter((x) => x !== c);
      if (!silent) { changed(); if (S.sel && !S.sel.isConnected) select(null); else if (S.sel) renderToolbar(); }
      return;
    }
    const el = bindEl(c);
    if (el) {
      unapplyEl(el, c);
      const m = changeMap.get(el);
      if (m) m.delete(c.scope);
    }
    S.changes = S.changes.filter((x) => x !== c);
    if (!silent) { changed(); if (S.sel) renderToolbar(); }
  }

  let saveTimer = null;
  function saveNow() {
    clearTimeout(saveTimer);
    S.writeId = Math.random().toString(36).slice(2);
    for (const c of S.changes) if (c.kind) refreshKind(c);
    try { chrome.storage.local.set({ [KEY]: S.changes.map(cloneData), [KEY + ':w']: S.writeId }); } catch { /* extension reloaded */ }
  }
  function save() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 250); }

  function changed() {
    save();
    renderBar();
    if (S.sheet === 'changes') renderSheet();
    renderNote();
  }

  // Changes saved by older versions miss some fields; fill them in.
  function upgrade(c) {
    if (!c || !c.descriptor) return null;
    c.id = c.id || Math.random().toString(36).slice(2, 10);
    c.scope = c.scope || 'all';
    c.props = c.props || {};
    c.attrs = c.attrs || {};
    c.dom = c.dom || {};
    c.orig = c.orig || {};
    c.origInline = c.origInline || {};
    c.origAttrs = c.origAttrs || {};
    if (c.origText === undefined) c.origText = null;
    c.tailwind = c.tailwind || [];
    c.descriptor.classes = c.descriptor.classes || [];
    c.descriptor.components = c.descriptor.components || [];
    if (c.usesTw === undefined) c.usesTw = TW.usesTailwind(c.descriptor.classes);
    if (c.candidates && !c.cands) c.cands = c.candidates;
    delete c.candidates;
    delete c.loading;
    return c;
  }

  function merge(list) {
    list = (list || []).map(upgrade).filter(Boolean);
    const byId = new Map(list.map((c) => [c.id, c]));
    for (const c of [...S.changes]) {
      if (!byId.has(c.id) && c.kind) { revertKind(c); S.changes = S.changes.filter((x) => x !== c); continue; }
      if (!byId.has(c.id)) { const el = bindEl(c); if (el) unapplyEl(el, c, c.fixed); S.changes = S.changes.filter((x) => x !== c); const m = el && changeMap.get(el); if (m) m.delete(c.scope); }
    }
    for (const data of list) {
      let c = S.changes.find((x) => x.id === data.id);
      if (data.kind) {
        if (c) { for (const k of Object.keys(data)) if (!k.startsWith('_')) c[k] = data[k]; }
        else { c = data; restoreKind(c); S.changes.push(c); }
        continue;
      }
      if (c) {
        const el = bindEl(c);
        if (el) for (const p of Object.keys(c.props)) restoreInline(el, c, p);
        for (const k of Object.keys(c)) if (!k.startsWith('_')) delete c[k];
        Object.assign(c, data);
        if (el) applyToEl(el, c);
      } else {
        c = data;
        const el = bindEl(c);
        if (el) applyToEl(el, c); else c.missing = true;
        S.changes.push(c);
      }
    }
    renderBar();
    if (S.sheet === 'changes') renderSheet();
  }

  async function restore() {
    let data;
    try { data = (await chrome.storage.local.get(KEY))[KEY]; } catch { return; }
    if (!Array.isArray(data) || !data.length) return;
    merge(data);
    const open = S.changes.filter((c) => !c.fixed).length;
    if (IS_TOP && open && !S.active) {
      toast(`Visual Fix kept ${open} change${open > 1 ? 's' : ''} from before. Click to review them.`, () => { activate(); openSheet(); });
    }
  }

  try {
    chrome.storage.onChanged.addListener((ch, area) => {
      if (area !== 'local' || !ch[KEY]) return;
      const w = ch[KEY + ':w'] && ch[KEY + ':w'].newValue;
      if (w && w === S.writeId) return;
      merge(ch[KEY].newValue || []);
    });
  } catch { /* not in an extension (tests) */ }

  // ------------------------------------------------------------------ site scan
  function scanSite() {
    // Does this site use Tailwind? Then new elements are written with Tailwind classes.
    let tw = 0;
    for (const el of [...document.querySelectorAll('body [class]')].slice(0, 500)) if (!isOurs(el) && TW.usesTailwind(classList(el))) tw++;
    S.siteTw = tw >= 8;
    const counts = new Map();
    const fonts = new Map();
    const cmap = { color: {}, 'background-color': {} };
    // Elements recoloured by a theme preview must not teach us "new colour = old class".
    const previewed = new Set();
    for (const c of S.changes) if (c.kind === 'theme') for (const a of c._affected || []) previewed.add(a[0]);
    let n = 0;
    for (const el of document.body.querySelectorAll('*')) {
      if (n++ > 5000) break;
      if (isOurs(el)) continue;
      const cs = getComputedStyle(el);
      const text = el.childNodes.length && [...el.childNodes].some((x) => x.nodeType === 3 && x.nodeValue.trim());
      if (text) { const h = hex(cs.color).slice(0, 7).toLowerCase(); counts.set(h, (counts.get(h) || 0) + 1); }
      if (!isTransparent(cs.backgroundColor)) { const h = hex(cs.backgroundColor).slice(0, 7).toLowerCase(); counts.set(h, (counts.get(h) || 0) + 2); }
      if (text) { const fam = fontName(cs); if (fam !== 'System font') fonts.set(fam, (fonts.get(fam) || 0) + 1); }
      if (!previewed.has(el)) for (const c of classList(el)) {
        if (c.includes(':')) continue;
        let m = /^text-([a-z]+(?:-[a-z0-9]+)*)$/.exec(c);
        if (m && !/^(xs|sm|base|lg|[2-9]?xl|left|center|right|justify|start|end|wrap|nowrap|ellipsis|clip|balance|pretty)$/.test(m[1])) {
          const h = hex(cs.color).slice(0, 7).toLowerCase(); if (!cmap.color[h]) cmap.color[h] = m[1];
        }
        m = /^bg-([a-z]+(?:-[a-z0-9]+)*)$/.exec(c);
        if (m && !/^(cover|contain|center|fixed|no-repeat|repeat|clip|gradient|none|left|right|top|bottom|auto|local|scroll|origin|blend)/.test(m[1]) && !isTransparent(cs.backgroundColor)) {
          const h = hex(cs.backgroundColor).slice(0, 7).toLowerCase(); if (!cmap['background-color'][h]) cmap['background-color'][h] = m[1];
        }
      }
    }
    S.palette = [...counts.entries()].sort((a, b) => b[1] - a[1]).map((e) => e[0]).slice(0, 16);
    S.colorMap = cmap;
    S.pageFonts = [...fonts.entries()].sort((a, b) => b[1] - a[1]).map((e) => e[0]).slice(0, 6);
  }
  function fontUrl(name) {
    return `https://fonts.googleapis.com/css2?family=${name.trim().replace(/\s+/g, '+')}:wght@400;500;600;700&display=swap`;
  }
  function ensureFontLoaded(url) {
    if (document.querySelector(`link[data-vf-font="${CSS.escape(url)}"]`)) return;
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = url; l.setAttribute('data-vf-font', url);
    document.head.appendChild(l);
  }
  let previewFontsLoaded = false;
  function loadFontPreviews() {
    if (previewFontsLoaded) return;
    previewFontsLoaded = true;
    ensureFontLoaded('https://fonts.googleapis.com/css2?' + GOOGLE_FONTS.map((f) => 'family=' + f.replace(/\s+/g, '+')).join('&') + '&display=swap&text=' + encodeURIComponent('AaBbCcDdEeFfGgHhIiJjKkLlMmNnOoPpQqRrSsTtUuVvWwXxYyZz '));
  }

  // ------------------------------------------------------------------ plain-words output
  const sideName = { top: 'top', right: 'right', bottom: 'bottom', left: 'left' };
  function swatch(v) { return `<span class="swd" style="background:${esc(hex(v))}"></span>${esc(hex(v).slice(0, 7))}`; }
  function changeLines(c, html) {
    const L = [];
    const e = html ? esc : (x) => x;
    const d = c.dom || {};
    const WHERE = { before: 'above', after: 'below', inside: 'inside' };
    if (c.kind === 'insert') {
      const w = c.insert ? c.insert.where : 'after';
      return [`Add a new ${e(c.label.toLowerCase())} ${WHERE[w] || w} ${e(elName(c.descriptor))}`];
    }
    if (c.kind === 'group') return [`Put ${c.count} items side by side into one box (a group)`, ...(c.moveTo ? [`Move the group ${WHERE[c.moveTo.where] || c.moveTo.where} ${e(c.moveTo.name || 'the element it was dropped on')}`] : [])];
    if (c.kind === 'theme') {
      const th = c.theme;
      return [th.type === 'color'
        ? (html ? `Change colour ${swatch(th.from)} to ${swatch(th.to)} everywhere on the site` : `Change the colour ${th.from} to ${th.to} everywhere on the site`)
        : `Change the font “${e(th.from)}” to “${e(th.to)}” everywhere on the site`];
    }
    if (d.unwrap) L.push('Ungroup: remove this box but keep everything inside it');
    if (d.moveTo) L.push(`Move it ${WHERE[d.moveTo.where] || d.moveTo.where} ${e(d.moveTo.name || 'the element it was dropped on')}`);
    if (d.delete) L.push('Delete it');
    if (d.duplicate) L.push(d.duplicate > 1 ? `Make ${d.duplicate} copies` : 'Make a copy');
    if (d.move) L.push(`Move ${d.move < 0 ? 'up/left' : 'down/right'}${Math.abs(d.move) > 1 ? ' ' + Math.abs(d.move) + ' places' : ''}`);
    if (c.text) L.push(`Text → “${e(trunc(c.text.to, 60))}”`);
    if (c.asset) L.push(`New image: ${e(c.asset.name)}`);
    for (const [a, v] of Object.entries(c.attrs)) {
      if (a === 'src' && c.asset) continue;
      if (a === 'srcset' || a === 'rel') continue;
      if (a === 'href') L.push(`Link goes to ${e(v.to || '(nothing)')}`);
      else if (a === 'alt') L.push(`Image description → “${e(v.to || '')}”`);
      else if (a === 'target') L.push(v.to === '_blank' ? 'Opens in a new tab' : 'Opens in the same tab');
      else L.push(`${e(a)} → ${e(v.to || '(removed)')}`);
    }
    for (const [p, v] of Object.entries(c.props)) {
      const f = v.from, t = v.to;
      let s;
      if (p === 'font-size') s = `Size ${px(f)} → ${px(t)}`;
      else if (p === 'font-weight') s = parseInt(t, 10) >= 600 && parseInt(f, 10) < 600 ? 'Bold on' : parseInt(t, 10) < 600 && parseInt(f, 10) >= 600 ? 'Bold off' : `Weight ${WEIGHT_NAME[parseInt(t, 10)] || t}`;
      else if (p === 'font-style') s = t === 'italic' ? 'Italic on' : 'Italic off';
      else if (p === 'text-decoration-line') s = String(t).includes('underline') ? 'Underline on' : 'Underline off';
      else if (p === 'font-family') s = `Font → ${e(t.split(',')[0].replace(/["']/g, ''))}`;
      else if (p === 'color') s = html ? `Text colour → ${swatch(t)}` : `Text colour ${hex(f).slice(0, 7)} → ${hex(t).slice(0, 7)}`;
      else if (p === 'background-color') s = isTransparent(t) ? 'No background' : html ? `Background → ${swatch(t)}` : `Background ${isTransparent(f) ? 'none' : hex(f).slice(0, 7)} → ${hex(t).slice(0, 7)}`;
      else if (p === 'text-align') s = `Align ${t}`;
      else if (p.startsWith('padding-')) s = `Space inside (${sideName[p.slice(8)]}) ${px(f)} → ${px(t)}`;
      else if (p.startsWith('margin-')) s = `Space outside (${sideName[p.slice(7)]}) ${px(f)} → ${px(t)}`;
      else if (p === 'gap') s = `Gap between items ${px(f)} → ${px(t)}`;
      else if (p === 'border-radius') s = `Corners ${px(f)} → ${px(t)}`;
      else if (p === 'opacity') s = `Transparency ${Math.round((1 - parseFloat(t)) * 100)}%`;
      else if (p === 'width') s = `Width ${px(f)} → ${px(t)}`;
      else if (p === 'height') s = `Height ${px(f)} → ${px(t)}`;
      else if (p === 'line-height') s = `Line spacing → ${e(t)}`;
      else if (p === 'letter-spacing') s = `Letter spacing → ${e(t)}`;
      else if (p === 'display') s = t === 'none' ? 'Hidden' : `Display ${e(t)}`;
      else s = `${e(p)}: ${e(f)} → ${e(t)}`;
      L.push(s);
    }
    return L;
  }
  const twText = (t) => (t.from && t.to ? `replace \`${t.from}\` with \`${t.to}\`` : t.to ? `add \`${t.to}\`` : `remove \`${t.from}\``);
  function elName(d) {
    if (!d) return 'element';
    if (d.tag === 'theme') return 'Site theme';
    const txt = d.text || d.fullText;
    return `${friendly(d.tag)}${txt ? ` “${trunc(txt, 50)}”` : ''}`;
  }
  function buildPrompt(list) {
    const out = [
      'Please make these exact changes to my website code.',
      'Change ONLY what is listed. Do not redesign, rename, reformat or touch anything else.',
      '',
    ];
    list.forEach((c, i) => {
      const d = c.descriptor;
      if (c.kind) {
        if (c.kind === 'insert' || c.kind === 'group') refreshKind(c);
        const loc = (c.result && c.result.relPath) ? c.result : bestCand(c);
        out.push(`${i + 1}. ${changeLines(c, false)[0]}${d && d.page ? ` (page ${d.page})` : ''}.`);
        if (c.kind !== 'theme' && loc && loc.relPath) out.push(`   Code location of that element: ${loc.relPath} line ${loc.line}`);
        if (c.kind === 'insert') out.push('   Use this markup, written in the same style as the rest of my project (Tailwind classes if I use Tailwind):', '   ```html', ...c.insert.html.split('\n').map((l) => '   ' + l), '   ```');
        if (c.kind === 'group') out.push(`   The box should be: ${c.group.open.html}`);
        if (c.kind === 'theme') out.push(c.theme.type === 'color'
          ? '   Update it in CSS, the Tailwind config and any classes that use it.'
          : `   Update every font-family setting.${c.theme.link ? ` Load it with <link rel="stylesheet" href="${c.theme.link}">.` : ''}`);
        if (c.assets && c.assets.length) out.push(`   I will give you the image file(s): ${c.assets.map((a) => a.name).join(', ')}.`);
        out.push('');
        return;
      }
      const where = d.components && d.components.length ? ` inside the <${d.components[0]}> component` : '';
      out.push(`${i + 1}. The <${d.tag}> element${d.text ? ` with the text "${trunc(d.text, 90)}"` : d.fullText ? ` containing "${trunc(d.fullText, 60)}"` : ''}${where} on the page ${d.page || '/'}`);
      if (d.classes.length) out.push(`   Current classes: ${d.classes.join(' ')}`);
      const loc = (c.result && c.result.relPath) ? c.result : bestCand(c);
      if (loc && loc.relPath) out.push(`   Code location: ${loc.relPath} line ${loc.line}`);
      if (c.scope !== 'all') out.push(`   Apply this ONLY on ${{ mobile: 'phones (screens narrower than 768px)', tablet: 'tablets (768–1023px wide)', desktop: 'computers (1024px and wider)' }[c.scope]}. Other screen sizes must stay exactly as they are.`);
      out.push('   Changes:');
      for (const line of changeLines(c, false)) out.push(`   - ${line}`);
      if (c.asset) out.push(`   - I will give you the new image file "${c.asset.name}". Save it with the site's other images and use it here.`);
      if (c.fontLink) out.push(`   - Load the font with: <link rel="stylesheet" href="${c.fontLink}">`);
      if (c.tailwind.length) out.push(`   Tailwind: ${c.tailwind.map(twText).join('; ')}`);
      if (d.repeatCount > 1) out.push(`   Note: ${d.repeatCount} elements on the page share this markup (a list or reused component), so a code change affects all ${d.repeatCount}.`);
      out.push('');
    });
    out.push('When you are done, tell me which file(s) and line(s) you changed.');
    return out.join('\n');
  }
  function buildCss(list) {
    const MQ = { mobile: '@media (max-width: 767px)', tablet: '@media (min-width: 768px) and (max-width: 1023px)', desktop: '@media (min-width: 1024px)' };
    return list.filter((c) => Object.keys(c.props).length).map((c) => {
      const d = c.descriptor;
      const sel = d.id ? '#' + d.id : d.classes.filter((x) => /^[\w-]+$/.test(x)).length ? d.tag + '.' + d.classes.filter((x) => /^[\w-]+$/.test(x)).join('.') : d.selector;
      const body = Object.entries(c.props).map(([p, v]) => `  ${p}: ${/color/.test(p) && !isTransparent(v.to) ? hex(v.to) : v.to};`).join('\n');
      const rule = `${sel} {\n${body}\n}`;
      return c.scope !== 'all' ? `${MQ[c.scope]} {\n${rule.replace(/^/gm, '  ')}\n}` : rule;
    }).join('\n\n');
  }

  // ------------------------------------------------------------------ best match (same rules as the editor)
  function bestCand(c) {
    const code = (c.cands || []).filter((x) => x.kind !== 'css');
    if (!code.length) return null;
    const exact = code.find((x) => x.kind === 'exact');
    if (exact) return exact;
    const onlyText = c.text && !Object.keys(c.props).length && !Object.keys(c.attrs).length && !hasDom(c);
    const markup = code.find((x) => x.kind === 'markup');
    if (onlyText) { const data = code.find((x) => x.kind === 'data'); if (data && (!markup || !markup.reasons.includes('text'))) return data; }
    const b = markup || code[0];
    return b.score >= 40 ? b : null;
  }
  function candLabel(x) {
    if (x.kind === 'exact') return ['good', 'Exact spot'];
    if (x.kind === 'css') return ['warn', 'Style rule'];
    if (x.kind === 'data') return ['warn', 'Where the words are'];
    if (x.score >= 70) return ['good', 'Best match'];
    if (x.score >= 45) return ['ok', 'Likely'];
    return ['warn', 'Maybe'];
  }

  // ------------------------------------------------------------------ UI
  const CSS_TEXT = `
  :host { all: initial; }
  * { box-sizing: border-box; font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  .ui { --bg:#ffffff; --fg:#1e1b2e; --mut:#6e6a85; --line:#e6e3ef; --soft:#f4f2fa; --hov:#efecf8; --acc:#7c5cff; --acc-bg:#ede9fe; --acc-fg:#5b3fd9; --ok:#15803d; --ok-bg:#dcfce7; --warn:#a16207; --warn-bg:#fef3c7; --bad:#dc2626; --shadow:0 8px 30px rgba(24,18,52,.18), 0 1px 3px rgba(24,18,52,.10);
    color: var(--fg); font-size: 13px; }
  @media (prefers-color-scheme: dark) { .ui { --bg:#211f2b; --fg:#eeedf5; --mut:#a9a5bd; --line:#383447; --soft:#2a2736; --hov:#322e40; --acc-bg:#3a2f6e; --acc-fg:#cfc4ff; --ok:#4ade80; --ok-bg:#14361f; --warn:#fbbf24; --warn-bg:#3d2f0b; } }
  .box { position: fixed; pointer-events: none; z-index: 2147483640; display: none; }
  .hover { outline: 1.5px solid var(--acc); outline-offset: 0; background: rgba(124,92,255,.06); }
  .sel { outline: 2px solid var(--acc); }
  .prob { outline: 2px dashed #ef4444; background: rgba(239,68,68,.08); }
  .h { position: absolute; width: 11px; height: 11px; background: #fff; border: 2px solid var(--acc); border-radius: 50%; pointer-events: auto; }
  .h.nw { left: -6px; top: -6px; cursor: nwse-resize; } .h.ne { right: -6px; top: -6px; cursor: nesw-resize; }
  .h.sw { left: -6px; bottom: -6px; cursor: nesw-resize; } .h.se { right: -6px; bottom: -6px; cursor: nwse-resize; }
  .lbl { position: fixed; z-index: 2147483641; pointer-events: none; display: none; background: var(--acc); color: #fff; font: 600 11px/1 ui-sans-serif, system-ui, sans-serif; padding: 4px 7px; border-radius: 5px; white-space: nowrap; }
  button { font: inherit; color: inherit; background: none; border: 0; cursor: pointer; padding: 0; }
  button:disabled { opacity: .4; cursor: default; }
  input, select { font: inherit; color: var(--fg); background: var(--soft); border: 1px solid var(--line); border-radius: 7px; padding: 6px 8px; min-width: 0; }
  input:focus { outline: 2px solid var(--acc); outline-offset: -1px; }
  kbd { font: 11px ui-monospace, Consolas, monospace; color: var(--mut); margin-left: auto; }
  .tb { position: fixed; z-index: 2147483646; display: none; align-items: center; gap: 2px; background: var(--bg); border: 1px solid var(--line); border-radius: 12px; padding: 4px; box-shadow: var(--shadow); white-space: nowrap; }
  .tb .note { position: absolute; top: 100%; left: 8px; margin-top: 4px; background: var(--warn-bg); color: var(--warn); font-size: 11px; padding: 3px 8px; border-radius: 6px; white-space: nowrap; }
  .ib { height: 32px; min-width: 32px; padding: 0 7px; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
  .ib:hover:not(:disabled) { background: var(--hov); }
  .ib.on { background: var(--acc-bg); color: var(--acc-fg); }
  .ib.lab { font-weight: 500; }
  .sep { width: 1px; height: 22px; background: var(--line); margin: 0 3px; }
  .font { max-width: 150px; overflow: hidden; text-overflow: ellipsis; justify-content: space-between; border: 1px solid var(--line); }
  .size { display: inline-flex; align-items: center; border: 1px solid var(--line); border-radius: 8px; height: 32px; }
  .size button { width: 26px; height: 30px; display: inline-flex; align-items: center; justify-content: center; border-radius: 7px; }
  .size button:hover { background: var(--hov); }
  .size input { width: 40px; border: 0; background: transparent; text-align: center; padding: 0; -moz-appearance: textfield; }
  .size input::-webkit-inner-spin-button { -webkit-appearance: none; }
  .cA { display: inline-flex; flex-direction: column; align-items: center; line-height: 1; font-weight: 700; font-size: 15px; }
  .cA i { display: block; width: 18px; height: 4px; border-radius: 2px; margin-top: 2px; border: 1px solid rgba(0,0,0,.15); }
  .cB { width: 20px; height: 20px; border-radius: 6px; border: 1px solid var(--line); }
  .scope { height: 32px; padding: 0 9px; border-radius: 8px; display: inline-flex; align-items: center; gap: 6px; color: var(--mut); font-size: 12px; }
  .scope:hover { background: var(--hov); color: var(--fg); }
  .scope.special { background: var(--acc-bg); color: var(--acc-fg); }
  .pop { position: fixed; z-index: 2147483647; display: none; width: 280px; max-height: min(460px, calc(100vh - 24px)); overflow: auto; background: var(--bg); border: 1px solid var(--line); border-radius: 12px; box-shadow: var(--shadow); padding: 12px; }
  .pop h4 { margin: 0 0 8px; font-size: 13px; font-weight: 600; }
  .pop .sub { color: var(--mut); font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .4px; margin: 10px 0 6px; }
  .sws { display: grid; grid-template-columns: repeat(8, 1fr); gap: 6px; }
  .sw { aspect-ratio: 1; border-radius: 50%; border: 1px solid rgba(0,0,0,.15); }
  .sw:hover { transform: scale(1.12); box-shadow: 0 0 0 2px var(--acc); }
  .row { display: flex; gap: 6px; align-items: center; margin-top: 8px; }
  .grow { flex: 1; width: 0; }
  .btn { height: 32px; padding: 0 12px; border-radius: 8px; border: 1px solid var(--line); background: var(--bg); display: inline-flex; align-items: center; justify-content: center; gap: 6px; font-weight: 500; }
  .btn:hover:not(:disabled) { background: var(--hov); }
  .btn.primary { background: var(--acc); border-color: var(--acc); color: #fff; }
  .btn.primary:hover:not(:disabled) { filter: brightness(1.08); background: var(--acc); }
  .btn.full { width: 100%; }
  .linkbtn { color: var(--acc-fg); font-weight: 500; font-size: 12px; }
  .linkbtn:hover { text-decoration: underline; }
  .fi { display: block; width: 100%; text-align: left; padding: 7px 8px; border-radius: 7px; font-size: 15px; }
  .fi:hover { background: var(--hov); }
  .fi.on { background: var(--acc-bg); color: var(--acc-fg); }
  .mi { display: flex; align-items: center; gap: 10px; width: 100%; text-align: left; padding: 8px; border-radius: 7px; }
  .mi:hover { background: var(--hov); }
  .mi.danger { color: var(--bad); }
  .mrow { display: flex; align-items: center; gap: 10px; padding: 6px 8px; }
  .mrow span { width: 96px; color: var(--mut); font-size: 12px; }
  hr { border: 0; border-top: 1px solid var(--line); margin: 6px 0; }
  .quad { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; }
  .quad input { width: 100%; text-align: center; padding: 6px 2px; }
  .quad-l { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; font-size: 10px; color: var(--mut); text-align: center; margin-top: 3px; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .chip { font-size: 12px; padding: 3px 9px; border-radius: 999px; background: var(--soft); border: 1px solid var(--line); }
  .chip:hover { border-color: var(--acc); }
  .opt { display: block; width: 100%; text-align: left; padding: 9px 10px; border-radius: 8px; border: 1px solid var(--line); margin-top: 6px; }
  .opt b { display: flex; align-items: center; gap: 8px; font-weight: 600; }
  .opt small { color: var(--mut); display: block; margin: 3px 0 0 24px; }
  .opt.on { border-color: var(--acc); background: var(--acc-bg); }
  .layer { display: block; width: 100%; text-align: left; padding: 6px 8px; border-radius: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .layer:hover { background: var(--hov); }
  .layer.cur { background: var(--acc); color: #fff; }
  .layer small { color: var(--mut); } .layer.cur small { color: #e5defe; }
  .bar { position: fixed; z-index: 2147483646; left: 50%; bottom: 16px; transform: translateX(-50%); display: none; align-items: center; gap: 4px; background: var(--bg); border: 1px solid var(--line); border-radius: 14px; padding: 5px; box-shadow: var(--shadow); white-space: nowrap; }
  .logo { color: var(--acc); font-weight: 800; padding: 0 6px 0 8px; display: inline-flex; align-items: center; gap: 6px; }
  .logo span { color: var(--fg); font-weight: 600; }
  .seg { display: inline-flex; background: var(--soft); border-radius: 9px; padding: 2px; }
  .seg .ib { height: 28px; min-width: 30px; }
  .seg .ib.on { background: var(--bg); color: var(--acc-fg); box-shadow: 0 1px 2px rgba(0,0,0,.12); }
  .dot { width: 8px; height: 8px; border-radius: 50%; background: #a1a1aa; margin: 0 6px; }
  .dot.on { background: #22c55e; }
  .send { height: 34px; padding: 0 12px 0 14px; border-radius: 10px; background: var(--acc); color: #fff; display: inline-flex; align-items: center; gap: 8px; font-weight: 600; }
  .send .n { background: rgba(255,255,255,.25); border-radius: 999px; padding: 1px 7px; font-size: 12px; }
  .send:hover { filter: brightness(1.08); }
  .sheet { position: fixed; z-index: 2147483646; left: 50%; bottom: 70px; transform: translateX(-50%); width: min(560px, calc(100vw - 24px)); max-height: min(66vh, 640px); display: none; flex-direction: column; background: var(--bg); border: 1px solid var(--line); border-radius: 16px; box-shadow: var(--shadow); }
  .sh-h { display: flex; align-items: center; gap: 8px; padding: 12px 12px 10px 16px; border-bottom: 1px solid var(--line); }
  .sh-h b { font-size: 15px; } .sh-h .mut { color: var(--mut); flex: 1; }
  .sh-list { overflow: auto; padding: 10px 12px; flex: 1; }
  .sh-f { display: flex; gap: 8px; flex-wrap: wrap; padding: 10px 12px 12px; border-top: 1px solid var(--line); }
  .banner { margin: 10px 12px 0; padding: 10px 12px; border-radius: 10px; background: var(--warn-bg); color: var(--warn); line-height: 1.45; }
  .cc { border: 1px solid var(--line); border-radius: 12px; padding: 10px 12px; margin-bottom: 8px; }
  .cc.done { background: var(--soft); }
  .cc-h { display: flex; align-items: center; gap: 6px; }
  .cc-h .nm { flex: 1; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .cc-h .ib { height: 28px; min-width: 28px; color: var(--mut); }
  .tag { font-size: 11px; padding: 2px 7px; border-radius: 999px; background: var(--acc-bg); color: var(--acc-fg); font-weight: 600; }
  .cc ul { margin: 6px 0 0; padding-left: 18px; line-height: 1.7; }
  .swd { display: inline-block; width: 11px; height: 11px; border-radius: 3px; vertical-align: -1px; margin-right: 4px; border: 1px solid rgba(0,0,0,.2); }
  .st { margin-top: 8px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; color: var(--mut); font-size: 12px; }
  .st b { color: var(--fg); font-weight: 600; }
  .st.ok { color: var(--ok); } .st.bad { color: var(--bad); }
  .st .sp { flex: 1; }
  .manual { margin-top: 6px; font-size: 12px; color: var(--warn); line-height: 1.5; }
  .cand { display: flex; align-items: center; gap: 8px; padding: 6px 0; border-top: 1px dashed var(--line); font-size: 12px; }
  .cand code { font: 12px ui-monospace, Consolas, monospace; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .k { font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 4px; text-transform: uppercase; letter-spacing: .3px; }
  .k.good { background: var(--ok-bg); color: var(--ok); } .k.ok { background: var(--acc-bg); color: var(--acc-fg); } .k.warn { background: var(--warn-bg); color: var(--warn); }
  .flash { min-height: 0; padding: 0 16px; font-size: 12px; color: var(--ok); }
  .flash:not(:empty) { padding: 0 16px 10px; }
  .empty { color: var(--mut); text-align: center; padding: 24px 12px; line-height: 1.6; }
  .toast { position: fixed; z-index: 2147483647; left: 50%; bottom: 76px; transform: translateX(-50%); background: #1e1b2e; color: #fff; padding: 10px 14px; border-radius: 10px; box-shadow: var(--shadow); max-width: min(520px, calc(100vw - 24px)); line-height: 1.45; cursor: default; }
  .toast.click { cursor: pointer; }
  .device { position: fixed; inset: 0; z-index: 2147483645; background: rgba(20,17,35,.78); display: none; flex-direction: column; align-items: center; padding: 14px; gap: 10px; }
  .dv-h { display: flex; align-items: center; gap: 10px; background: var(--bg); border-radius: 12px; padding: 5px 5px 5px 12px; box-shadow: var(--shadow); }
  .dv-frame { background: #fff; border-radius: 22px; overflow: hidden; box-shadow: 0 0 0 10px #0f0d18, var(--shadow); max-height: calc(100vh - 110px); }
  .dv-frame iframe { width: 100%; height: 100%; border: 0; display: block; background: #fff; }
  .dv-tip { color: #e9e6f5; font-size: 12px; }
  .hidden-file { display: none; }
  .msel { outline: 2px solid var(--acc); outline-offset: 1px; background: rgba(124,92,255,.06); }
  .marq { position: fixed; z-index: 2147483645; display: none; pointer-events: none; border: 1.5px solid var(--acc); background: rgba(124,92,255,.10); border-radius: 3px; }
  .dropline { position: fixed; z-index: 2147483644; display: none; pointer-events: none; background: var(--acc); border-radius: 3px; }
  .cnt { font-weight: 600; padding: 0 8px; color: var(--acc-fg); }
  .chip.on { background: var(--acc-bg); border-color: var(--acc); color: var(--acc-fg); }
  .tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 8px; }
  .tile { border: 1px solid var(--line); border-radius: 10px; padding: 10px 6px; display: flex; flex-direction: column; align-items: center; gap: 6px; font-size: 12px; font-weight: 500; background: var(--bg); }
  .tile:hover { border-color: var(--acc); background: var(--acc-bg); color: var(--acc-fg); }
  .tile .glyph { font-size: 20px; line-height: 1; color: var(--acc); }
  .trow { display: flex; align-items: center; gap: 8px; padding: 6px 0; border-bottom: 1px dashed var(--line); }
  .trow code { font: 12px ui-monospace, Consolas, monospace; }
  .trow input[type=color] { width: 40px; height: 30px; padding: 2px; }
  .trow select { max-width: 160px; }
  .sh-list .sub { color: var(--mut); font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .4px; margin: 12px 0 8px; }
  .mut { color: var(--mut); }
  .tb { flex-wrap: wrap; max-width: calc(100vw - 16px); }
  .bar { max-width: calc(100vw - 12px); }
  @media (max-width: 600px) {
    .logo span, .bar .blabel, .bar .sep { display: none; }
    .send { padding: 0 10px; }
    .tb .sep { display: none; }
    .scope .slabel { display: none; }
    .font { max-width: 96px; }
    .sheet { bottom: 64px; }
  }
  `;

  function mount() {
    if (host) return;
    host = document.createElement('vf-root');
    host.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;z-index:2147483647;';
    root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${CSS_TEXT}</style><div class="ui">
      <div class="box hover"></div>
      <div class="box sel"><span class="h nw" data-h="nw"></span><span class="h ne" data-h="ne"></span><span class="h sw" data-h="sw"></span><span class="h se" data-h="se"></span></div>
      <div class="probs"></div>
      <div class="lbl"></div>
      <div class="tb"></div>
      <div class="pop"></div>
      <div class="sheet"></div>
      <div class="bar"></div>
      <div class="device"></div>
      <div class="toasts"></div>
      <input type="file" accept="image/*" class="hidden-file">
      <div class="dropline"></div>
      <div class="marq"></div>
    </div>`;
    const q = (s) => root.querySelector(s);
    els = { ui: q('.ui'), hover: q('.hover'), sel: q('.sel'), probs: q('.probs'), lbl: q('.lbl'), tb: q('.tb'), pop: q('.pop'), sheet: q('.sheet'), bar: q('.bar'), device: q('.device'), toasts: q('.toasts'), file: q('.hidden-file'), drop: q('.dropline'), marq: q('.marq') };
    root.addEventListener('click', onUiClick);
    root.addEventListener('input', onUiInput);
    root.addEventListener('change', onUiChange);
    root.addEventListener('keydown', onUiKey);
    root.addEventListener('mouseover', onUiHover);
    root.addEventListener('pointerdown', onHandleDown);
    els.file.addEventListener('change', onFilePicked);
    (document.documentElement || document.body).appendChild(host);
  }

  let toastTimer = null;
  function toast(text, onClick) {
    mount();
    els.toasts.innerHTML = '';
    const t = document.createElement('div');
    t.className = 'toast' + (onClick ? ' click' : '');
    t.textContent = text;
    if (S.sheet) { t.style.bottom = 'auto'; t.style.top = '16px'; }
    if (onClick) t.addEventListener('click', () => { t.remove(); onClick(); });
    els.toasts.appendChild(t);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.remove(), onClick ? 9000 : 3200);
  }

  // ----- toolbar
  function renderToolbar() {
    if (!root) return;
    const el = S.sel;
    if (!el || !el.isConnected || !S.active) { els.tb.style.display = 'none'; els.tb.innerHTML = ''; return; }
    const cs = getComputedStyle(el);
    const kind = kindOf(el);
    const link = el.closest('a');
    const colorBtn = `<button class="ib" data-a="pop" data-pop="color" data-prop="color" title="Text colour"><span class="cA">A<i style="background:${esc(hex(cs.color).slice(0, 7))}"></i></span></button>`;
    const bgBtn = `<button class="ib" data-a="pop" data-pop="color" data-prop="background-color" title="Background colour"><span class="cB" style="background:${isTransparent(cs.backgroundColor) ? 'repeating-conic-gradient(#ddd 0 25%, #fff 0 50%) 50%/8px 8px' : esc(hex(cs.backgroundColor))}"></span></button>`;
    const multi = S.multi.filter((x) => x.isConnected);
    if (multi.length > 1) {
      // Several items selected: Canva-style group toolbar.
      els.tb.innerHTML = [
        `<span class="cnt">${multi.length} selected</span><button class="ib" data-grip title="Drag to move them all together">${icon('move')}</button><span class="sep"></span>`,
        colorBtn, bgBtn,
        `<button class="ib" data-a="bold" title="Bold for all"><b style="font-size:15px">B</b></button>`,
        `<button class="ib" data-a="italic" title="Italic for all"><i style="font-size:15px;font-family:Georgia,serif">I</i></button>`,
        `<span class="size"><button data-a="size" data-d="-1" title="Smaller">${icon('minus', 14)}</button><input data-size type="number" min="1" value="${px(cs.fontSize)}" title="Font size for all"><button data-a="size" data-d="1" title="Bigger">${icon('plus', 14)}</button></span>`,
        `<button class="ib" data-a="pop" data-pop="spacing" title="Spacing for all">${icon('spacing')}</button>`,
        `<button class="ib" data-a="pop" data-pop="corners" title="Corners for all">${icon('corners')}</button>`,
        '<span class="sep"></span>',
        `<button class="ib lab" data-a="group" title="Put them in one box (Ctrl+G)">${icon('group')} Group</button>`,
        `<button class="ib" data-a="clearmulti" title="Select just one">${icon('x')}</button>`,
      ].join('');
      els.tb.style.display = 'flex';
      if (S.popover) renderPopover();
      return;
    }
    const parts = [
      `<button class="ib" data-a="parent" title="Select the box around this">${icon('parent')}</button>`,
      `<button class="ib" data-grip title="Drag to move it anywhere">${icon('move')}</button><span class="sep"></span>`,
    ];
    if (kind === 'text') {
      const fam = fontName(cs);
      const w = parseInt(cs.fontWeight, 10) || 400;
      const align = cs.textAlign === 'start' ? 'left' : cs.textAlign === 'end' ? 'right' : cs.textAlign;
      parts.push(
        `<button class="ib font" data-a="pop" data-pop="font" title="Font">${esc(fam)} ${icon('chev', 12)}</button>`,
        `<span class="size"><button data-a="size" data-d="-1" title="Smaller">${icon('minus', 14)}</button><input data-size type="number" min="1" value="${px(cs.fontSize)}" title="Font size"><button data-a="size" data-d="1" title="Bigger">${icon('plus', 14)}</button></span>`,
        colorBtn,
        `<button class="ib${w >= 600 ? ' on' : ''}" data-a="bold" title="Bold (Ctrl+B)"><b style="font-size:15px">B</b></button>`,
        `<button class="ib${cs.fontStyle === 'italic' ? ' on' : ''}" data-a="italic" title="Italic (Ctrl+I)"><i style="font-size:15px;font-family:Georgia,serif">I</i></button>`,
        `<button class="ib${cs.textDecorationLine.includes('underline') ? ' on' : ''}" data-a="underline" title="Underline (Ctrl+U)"><u style="font-size:15px">U</u></button>`,
        `<button class="ib" data-a="align" title="Alignment: ${esc(align)} (click to change)">${icon(['left', 'center', 'right', 'justify'].includes(align) ? align : 'left')}</button>`,
        '<span class="sep"></span>',
        `<button class="ib" data-a="pop" data-pop="spacing" title="Spacing">${icon('spacing')}</button>`,
      );
    } else if (kind === 'image') {
      parts.push(
        `<button class="ib lab" data-a="replace" title="Replace image">${icon('image')} Replace</button>`,
        `<button class="ib lab" data-a="pop" data-pop="alt" title="Describe the image for Google and screen readers">Alt text</button>`,
        `<button class="ib" data-a="pop" data-pop="corners" title="Rounded corners">${icon('corners')}</button>`,
        `<button class="ib" data-a="pop" data-pop="spacing" title="Spacing">${icon('spacing')}</button>`,
      );
    } else {
      parts.push(colorBtn, bgBtn,
        `<button class="ib" data-a="pop" data-pop="layout" title="Layout: rows, columns, alignment, width, show/hide">${icon('layout')}</button>`,
        `<button class="ib" data-a="pop" data-pop="spacing" title="Spacing">${icon('spacing')}</button>`,
        `<button class="ib" data-a="pop" data-pop="corners" title="Rounded corners">${icon('corners')}</button>`);
    }
    if (link) parts.push(`<button class="ib" data-a="pop" data-pop="link" title="Edit link">${icon('link')}</button>`);
    parts.push(`<button class="ib" data-a="openadd" title="Add something here">${icon('plus')}</button>`);
    parts.push(`<button class="ib" data-a="pop" data-pop="more" title="More: move, copy, delete, group, layers">${icon('more')}</button>`);
    parts.push('<span class="sep"></span>');
    parts.push(`<button class="scope${S.scope !== 'all' ? ' special' : ''}" data-a="pop" data-pop="scope" title="Where this change applies">${icon(SCOPE_ICON[S.scope], 14)} <span class="slabel">${SCOPE_LABEL[S.scope]}</span> ${icon('chev', 12)}</button>`);
    parts.push('<span class="note" hidden></span>');
    els.tb.innerHTML = parts.join('');
    els.tb.style.display = 'flex';
    renderNote();
    if (S.popover) renderPopover();
  }
  function renderNote() {
    if (!root || !S.sel) return;
    const n = els.tb.querySelector('.note');
    if (!n) return;
    const d = S.sel.__vfRepeat ?? (S.sel.__vfRepeat = describe(S.sel).repeatCount);
    n.hidden = !(d > 1);
    n.textContent = d > 1 ? `${d} like this on the page. A fix in code changes all of them.` : '';
  }

  // ----- popovers
  function openPop(type, prop, anchor) {
    if (S.popover && S.popover.type === type && S.popover.prop === prop) { closePop(); return; }
    S.popover = { type, prop, anchor: anchor || type };
    if (type === 'font') loadFontPreviews();
    renderPopover();
  }
  function closePop() { S.popover = null; if (els.pop) { els.pop.style.display = 'none'; els.pop.innerHTML = ''; } }

  function renderPopover() {
    const p = S.popover;
    const el = S.sel;
    if (!p || (!el && !['scope'].includes(p.type))) { closePop(); return; }
    const cs = el ? getComputedStyle(el) : null;
    let h = '';
    if (p.type === 'font') {
      const cur = fontName(cs);
      const item = (f) => `<button class="fi${f === cur ? ' on' : ''}" data-a="font" data-font="${esc(f)}" style="font-family:'${esc(f)}',system-ui">${esc(f)}</button>`;
      h = `<h4>Font</h4><input class="grow" style="width:100%" data-fontsearch placeholder="Search fonts">
        ${S.pageFonts.length ? `<div class="sub">On this website</div>${S.pageFonts.map(item).join('')}` : ''}
        <div class="sub">Popular Google Fonts</div>${GOOGLE_FONTS.map(item).join('')}
        <div class="sub">Basic</div>${BASIC_FONTS.map(item).join('')}`;
    } else if (p.type === 'color') {
      const isBg = p.prop === 'background-color';
      const curV = cs.getPropertyValue(p.prop);
      const curHex = isTransparent(curV) ? '#ffffff' : hex(curV).slice(0, 7);
      const sw = (c) => `<button class="sw" data-a="setcolor" data-v="${c}" style="background:${c}" title="${c}"></button>`;
      h = `<h4>${isBg ? 'Background colour' : 'Text colour'}</h4>
        ${S.palette.length ? `<div class="sub">This website's colours</div><div class="sws">${S.palette.map(sw).join('')}</div>` : ''}
        <div class="sub">Basic colours</div><div class="sws">${BASIC_COLORS.map(sw).join('')}</div>
        <div class="sub">Custom</div>
        <div class="row"><input type="color" data-colorpick value="${curHex}" style="width:40px;height:34px;padding:2px"><input class="grow" data-colorhex value="${curHex}"><button class="btn" data-a="hexapply">Use</button></div>
        ${isBg ? '<div class="row"><button class="btn full" data-a="setcolor" data-v="transparent">No background</button></div>' : ''}`;
    } else if (p.type === 'spacing') {
      const q = (pre) => ['top', 'right', 'bottom', 'left'].map((s) => `<input type="number" data-p="${pre}-${s}" data-unit="px" value="${px(cs.getPropertyValue(pre + '-' + s))}">`).join('');
      const flex = /flex|grid/.test(cs.display);
      h = `<h4>Spacing</h4>
        <div class="sub">Space inside (padding)</div><div class="quad">${q('padding')}</div><div class="quad-l"><span>Top</span><span>Right</span><span>Bottom</span><span>Left</span></div>
        <div class="sub">Space outside (margin)</div><div class="quad">${q('margin')}</div><div class="quad-l"><span>Top</span><span>Right</span><span>Bottom</span><span>Left</span></div>
        ${flex ? `<div class="sub">Gap between items</div><input type="number" data-p="gap" data-unit="px" value="${px(cs.gap) || 0}" style="width:90px">` : ''}
        <div class="row" style="color:var(--mut);font-size:12px">To move something a little, change its space outside.</div>`;
    } else if (p.type === 'corners') {
      const r = px(cs.borderTopLeftRadius) || 0;
      h = `<h4>Rounded corners</h4><div class="row"><input type="range" min="0" max="64" class="grow" data-p="border-radius" data-unit="px" value="${r}"><input type="number" min="0" data-p="border-radius" data-unit="px" value="${r}" style="width:64px"></div>
        <div class="chips">${[0, 4, 8, 12, 16, 24, 9999].map((v) => `<button class="chip" data-a="radius" data-v="${v}">${v === 9999 ? 'Pill' : v === 0 ? 'Square' : v}</button>`).join('')}</div>`;
    } else if (p.type === 'link') {
      const a = el.closest('a');
      const href = a ? a.getAttribute('href') || '' : '';
      h = `<h4>Link</h4><div class="sub">Goes to</div><input data-linkurl style="width:100%" value="${esc(href)}" placeholder="https://… or #section">
        <div class="chips"><button class="chip" data-a="linkfill" data-v="https://wa.me/91">WhatsApp</button><button class="chip" data-a="linkfill" data-v="tel:+91">Phone call</button><button class="chip" data-a="linkfill" data-v="mailto:">Email</button><button class="chip" data-a="linkfill" data-v="#">Section on page</button></div>
        <label class="row" style="gap:8px"><input type="checkbox" data-linknew ${a && a.getAttribute('target') === '_blank' ? 'checked' : ''}> Open in a new tab</label>
        <div class="row"><button class="btn primary full" data-a="linksave">Save link</button></div>`;
    } else if (p.type === 'alt') {
      h = `<h4>Image description</h4><div style="color:var(--mut);font-size:12px;line-height:1.5">Helps Google and people using screen readers understand the image.</div>
        <div class="row"><input class="grow" data-alt value="${esc(el.getAttribute('alt') || '')}" placeholder="Doctor talking to a patient"></div>
        <div class="row"><button class="btn primary full" data-a="altsave">Save</button></div>`;
    } else if (p.type === 'scope') {
      h = `<h4>Where should this change apply?</h4>${scopeOptions().map((s) => `<button class="opt${S.scope === s ? ' on' : ''}" data-a="scope" data-v="${s}"><b>${icon(SCOPE_ICON[s], 16)} ${SCOPE_LABEL[s]}</b><small>${SCOPE_HELP[s]}</small></button>`).join('')}
        <div class="row" style="color:var(--mut);font-size:12px;line-height:1.5">${innerWidth >= 1024 ? 'To change phones only, open the phone preview from the bottom bar.' : 'Text, links and images always change on all screens.'}</div>`;
    } else if (p.type === 'more') {
      const kind = kindOf(el);
      h = `${kind === 'text' ? `<button class="mi" data-a="pop" data-pop="color" data-prop="background-color" data-anchor="more">${icon('fill')} Background colour</button>
          <button class="mi" data-a="pop" data-pop="corners" data-anchor="more">${icon('corners')} Rounded corners</button>` : ''}
        <div class="mrow"><span>Transparency</span><input type="range" min="0" max="100" class="grow" data-p="opacity" data-scale="100" value="${Math.round(parseFloat(cs.opacity) * 100)}"></div>
        ${kind === 'text' ? `<div class="mrow"><span>Line spacing</span><input class="grow" data-p="line-height" value="${esc(cs.lineHeight)}"></div>
          <div class="mrow"><span>Letter spacing</span><input class="grow" data-p="letter-spacing" value="${esc(cs.letterSpacing)}"></div>` : ''}
        <hr>
        <button class="mi" data-a="move" data-d="-1">${icon('up')} Move up / left <kbd>Alt+↑</kbd></button>
        <button class="mi" data-a="move" data-d="1">${icon('down')} Move down / right <kbd>Alt+↓</kbd></button>
        <button class="mi" data-a="duplicate">${icon('copy')} Duplicate <kbd>Ctrl+D</kbd></button>
        <button class="mi danger" data-a="delete">${icon('trash')} Delete <kbd>Del</kbd></button>
        <hr>
        <button class="mi" data-a="similar">${icon('similar')} Select all like this</button>
        ${el.children.length && kind !== 'text' ? `<button class="mi" data-a="ungroup">${icon('group')} Ungroup (remove this box, keep what is inside) <kbd>Ctrl+Shift+G</kbd></button>` : ''}
        ${kind !== 'text' ? `<button class="mi" data-a="pop" data-pop="layout" data-anchor="more">${icon('layout')} Layout</button>` : ''}
        <button class="mi" data-a="pop" data-pop="layers" data-anchor="more">${icon('layers')} Layers</button>
        <button class="mi" data-a="reset">${icon('reset')} Reset this element</button>
        <div class="mrow" style="color:var(--mut);font-size:12px">Tip: Shift+click to select more items.</div>`;
    } else if (p.type === 'layout') {
      h = layoutPopover(cs);
    } else if (p.type === 'layers') {
      const parents = [];
      let q = el.parentElement;
      while (q && q !== document.documentElement && parents.length < 6) { parents.unshift(q); q = q.parentElement; }
      const kids = [...el.children].filter((k) => !isOurs(k)).slice(0, 14);
      S.layerEls = [...parents, el, ...kids];
      const b = (n, i, depth, cur) => {
        const t = directText(n);
        return `<button class="layer${cur ? ' cur' : ''}" data-layer="${i}" style="padding-left:${8 + depth * 12}px">${esc(friendly(n.tagName.toLowerCase()))}${t ? ` <small>“${esc(trunc(t, 26))}”</small>` : ''}</button>`;
      };
      h = `<h4>Layers</h4>${parents.map((n, i) => b(n, i, i, false)).join('')}${b(el, parents.length, parents.length, true)}${kids.map((n, i) => b(n, parents.length + 1 + i, parents.length + 1, false)).join('')}`;
    }
    els.pop.innerHTML = h;
    els.pop.style.display = 'block';
    placePopover();
  }
  function placePopover() {
    if (!S.popover || els.pop.style.display === 'none') return;
    const a = els.tb.querySelector(`[data-pop="${S.popover.anchor}"]`) || els.tb;
    const r = a.getBoundingClientRect();
    const pr = els.pop.getBoundingClientRect();
    const tr = els.tb.getBoundingClientRect();
    let top = tr.bottom + 8;
    if (top + pr.height > innerHeight - 8) top = Math.max(8, tr.top - pr.height - 8);
    const left = Math.max(8, Math.min(r.left, innerWidth - pr.width - 8));
    els.pop.style.top = top + 'px';
    els.pop.style.left = left + 'px';
  }

  // ----- bottom bar
  function renderBar() {
    if (!root) return;
    if (!S.active || S.deviceOpen) { els.bar.style.display = 'none'; return; }
    const open = S.changes.filter((c) => !c.fixed).length;
    const total = S.changes.length;
    const dot = `<span class="dot${S.connected ? ' on' : ''}" title="${S.connected ? 'Code editor connected: ' + esc(S.editors.map((e) => e.workspace).join(', ')) : S.badToken ? 'Editor found, but the pairing code is wrong. Fix it in the Visual Fix popup.' : 'No code editor connected. You can still copy a prompt for AI.'}"></span>`;
    const devices = DEVICE
      ? `<span class="logo">◆ <span>${DEVICES[DEVICE].label} view</span></span><button class="ib" data-a="exitdevice" title="Back to the computer view">${icon('desktop')}<span class="blabel">Back</span></button>`
      : `<span class="logo">◆</span><span class="seg"><button class="ib on" title="Computer view">${icon('desktop')}</button><button class="ib" data-a="device" data-dev="tablet" title="Tablet view">${icon('tablet')}</button><button class="ib" data-a="device" data-dev="phone" title="Phone view">${icon('phone')}</button></span>`;
    els.bar.innerHTML = `${devices}<span class="sep"></span>
      <button class="ib lab${S.sheet === 'add' ? ' on' : ''}" data-a="openadd" title="Add elements or ready-made sections">${icon('plus')}<span class="blabel">Add</span></button>
      <button class="ib${S.sheet === 'theme' ? ' on' : ''}" data-a="opentheme" title="Site theme: change a colour or font everywhere">${icon('palette')}</button>
      <button class="ib" data-a="undo" title="Undo (Ctrl+Z)"${S.hist.length ? '' : ' disabled'}>${icon('undo')}</button>
      <button class="ib" data-a="check" title="Find layout problems, like things sticking out on phones">${icon('alert')}</button>
      ${dot}
      <button class="send" data-a="sheet">${icon('code')} <span>Send<span class="blabel"> to code</span></span>${total ? ` <span class="n">${open}</span>` : ''} ${icon(S.sheet === 'changes' ? 'chev' : 'chevUp', 14)}</button>
      ${DEVICE ? '' : `<button class="ib" data-a="off" title="Close Visual Fix (Esc)">${icon('x')}</button>`}`;
    els.bar.style.display = 'flex';
  }

  // ----- sheet
  function openSheet() {
    S.sheet = 'changes';
    renderBar();
    renderSheet();
    if (S.connected) for (const c of S.changes) if (!c.fixed && !c.cands && !c._loading) locateOne(c);
  }
  function closeSheet() { S.sheet = null; els.sheet.style.display = 'none'; renderBar(); S.problems = []; }

  function statusHtml(c) {
    if (c._busy) return '<div class="st">Fixing in your code…</div>';
    const r = c.result || {};
    if (c.fixed) {
      return `<div class="st ok">${icon('check', 14)} Done in <b>${esc(r.relPath || '')}</b>${r.line ? ', line ' + r.line : ''}<span class="sp"></span><button class="linkbtn" data-a="open">Open in editor</button></div>
        ${r.manual && r.manual.length ? `<div class="manual">Still to do by hand: ${esc(r.manual.join(' · '))} <button class="linkbtn" data-a="copyone">Copy prompt for this</button></div>` : ''}`;
    }
    if (r.error) return `<div class="st bad">${esc(r.error)}</div>`;
    if (r.notFound) return `<div class="st bad">Couldn't find this in your code. Copy the prompt for AI instead.</div>`;
    if (r.unsure) return `<div class="st">Not sure where this is. Pick the right place below.</div>`;
    if (r.manual && r.manual.length && !(r.applied && r.applied.length)) return `<div class="manual">This needs a change by hand: ${esc(r.manual.join(' · '))} <button class="linkbtn" data-a="copyone">Copy prompt for this</button></div>`;
    if (c._loading) return '<div class="st">Looking in your code…</div>';
    if (!S.connected) return '<div class="st">Connect your code editor to fix this automatically.</div>';
    if (c.locateError) return `<div class="st bad">${esc(c.locateError)}</div>`;
    if (c.cands) {
      const b = bestCand(c);
      if (b) return `<div class="st">${icon('check', 14)} Found in <b>${esc(b.relPath)}</b>, line ${b.line}<span class="sp"></span><button class="linkbtn" data-a="open">Open</button></div>`;
      return c.cands.length ? '<div class="st">Not sure where this is. Pick the right place below.</div>' : `<div class="st bad">Couldn't find this in your code. Copy the prompt for AI instead.</div>`;
    }
    return '';
  }

  function renderSheet() {
    if (!root) return;
    if (!S.sheet || !S.active) { els.sheet.style.display = 'none'; return; }
    if (S.sheet === 'problems') { renderProblems(); return; }
    if (S.sheet === 'add') { renderAdd(); return; }
    if (S.sheet === 'theme') { renderTheme(); return; }
    const list = S.changes;
    const open = list.filter((c) => !c.fixed).length;
    const done = list.length - open;
    const banner = S.connected ? '' : `<div class="banner">${S.badToken ? 'Your code editor is running, but the pairing code is wrong.' : 'Your code editor is not connected yet.'} Click the <b>V</b> icon in Chrome's toolbar to pair it. You can still copy a prompt for your AI tool.</div>`;
    const cards = list.map((c) => {
      const d = c.descriptor;
      const lines = changeLines(c, true);
      const others = c._others && c.cands ? c.cands.slice(0, 6).map((x, i) => {
        const [k, l] = candLabel(x);
        return `<div class="cand"><span class="k ${k}">${l}</span><code title="${esc(x.snippet)}">${esc(x.relPath)}:${x.line}</code>${x.kind !== 'css' ? `<button class="linkbtn" data-a="usecand" data-i="${i}">Fix here</button>` : ''}<button class="linkbtn" data-a="opencand" data-i="${i}">Open</button></div>`;
      }).join('') : '';
      const nCands = (c.cands || []).length;
      return `<div class="cc${c.fixed ? ' done' : ''}" data-id="${c.id}">
        <div class="cc-h"><span class="nm">${esc(c.kind === 'insert' ? `New ${c.label.toLowerCase()}` : c.kind ? c.label : elName(d))}</span>${c.kind ? '<span class="tag">Design</span>' : ''}${c.scope !== 'all' ? `<span class="tag">${SCOPE_LABEL[c.scope]}</span>` : ''}
          <button class="ib" data-a="pick" title="Show it on the page">${icon('eye', 15)}</button>
          <button class="ib" data-a="revert" title="Remove this change">${icon('undo', 15)}</button></div>
        <ul>${lines.map((x) => `<li>${x}</li>`).join('')}</ul>
        ${c.missing ? '<div class="manual">Not on the page right now (it may have changed or be on another page).</div>' : ''}
        ${statusHtml(c)}
        <div class="row">${!c.fixed ? `<button class="btn" data-a="fix"${S.connected ? '' : ' disabled'}>${icon('code', 14)} Fix in code</button>` : ''}
          ${nCands > 1 || (nCands && !bestCand(c)) ? `<button class="linkbtn" data-a="others">${c._others ? 'Hide other places' : `Other places (${nCands})`}</button>` : ''}
          <span class="grow"></span><button class="linkbtn" data-a="copyone">Copy prompt</button></div>
        ${others}</div>`;
    }).join('');
    els.sheet.innerHTML = `<div class="sh-h"><b>Send to code</b><span class="mut">${list.length ? `${open} to fix${done ? ` · ${done} done` : ''}` : ''}</span><button class="ib" data-a="closesheet" title="Close">${icon('x')}</button></div>
      ${banner}
      <div class="sh-list">${cards || '<div class="empty">No changes yet.<br>Click anything on the page and change it.</div>'}</div>
      ${list.length ? `<div class="sh-f">
        <button class="btn primary" data-a="fixall"${S.connected && open ? '' : ' disabled'}>${icon('code', 14)} Fix all in code</button>
        <button class="btn" data-a="prompt">${icon('spark', 14)} Copy prompt for AI</button>
        <button class="btn" data-a="css">Copy CSS</button>
        ${done ? '<button class="btn" data-a="cleardone">Clear done</button>' : ''}</div>` : ''}
      <div class="flash"></div>`;
    els.sheet.style.display = 'flex';
  }
  function flash(text, ok = true) {
    const f = els.sheet.querySelector('.flash');
    if (!f) { toast(text); return; }
    f.style.color = ok ? 'var(--ok)' : 'var(--bad)';
    f.textContent = text;
    setTimeout(() => { if (f.isConnected) f.textContent = ''; }, 4000);
  }

  // ----- layout problems
  function findProblems() {
    const W = document.documentElement.clientWidth;
    const list = [];
    for (const el of document.body.querySelectorAll('*')) {
      if (isOurs(el)) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (r.right > W + 1 || r.left < -1) {
        const cs = getComputedStyle(el);
        if (cs.position === 'fixed' || cs.visibility === 'hidden') continue;
        let clipped = false;
        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
          const pc = getComputedStyle(p);
          if (/(hidden|clip|auto|scroll)/.test(pc.overflowX)) { const pr = p.getBoundingClientRect(); if (pr.right <= W + 1 && pr.left >= -1) { clipped = true; break; } }
        }
        if (!clipped) list.push(el);
      }
    }
    const set = new Set(list);
    return list.filter((el) => ![...el.children].some((ch) => set.has(ch))).slice(0, 12);
  }
  function runCheck() {
    S.problems = findProblems();
    const sideways = document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
    if (!S.problems.length) { toast(sideways ? 'The page scrolls sideways, but no single element was found. Try the phone view.' : 'No layout problems found at this screen size.'); return; }
    S.sheet = 'problems';
    renderBar();
    renderSheet();
  }
  function renderProblems() {
    const W = document.documentElement.clientWidth;
    els.sheet.innerHTML = `<div class="sh-h"><b>Layout problems</b><span class="mut">${S.problems.length} found at ${W}px wide</span><button class="ib" data-a="closesheet">${icon('x')}</button></div>
      <div class="sh-list">${S.problems.map((el, i) => {
        const r = el.getBoundingClientRect();
        const by = Math.round(Math.max(r.right - W, -r.left));
        return `<div class="cc"><div class="cc-h"><span class="nm">${esc(elName(describe(el)))}</span><button class="btn" data-a="pickprob" data-i="${i}">Select</button></div>
          <div class="st">Sticks out of the screen by ${by}px. This makes the page scroll sideways. Try a smaller width, less padding, or smaller text for this screen size.</div></div>`;
      }).join('')}</div>`;
    els.sheet.style.display = 'flex';
  }

  // ----- device preview (top frame)
  function openDevice(dev) {
    if (!IS_TOP) return;
    const D = DEVICES[dev];
    S.deviceOpen = dev;
    select(null);
    closeSheet();
    stopListening();
    els.device.innerHTML = `<div class="dv-h"><b>${icon(dev)} ${D.label} preview</b><span style="color:var(--mut)">${D.w}px wide</span>
      <span class="seg"><button class="ib" data-a="device" data-dev="desktop" title="Computer view">${icon('desktop')}</button><button class="ib${dev === 'tablet' ? ' on' : ''}" data-a="device" data-dev="tablet">${icon('tablet')}</button><button class="ib${dev === 'phone' ? ' on' : ''}" data-a="device" data-dev="phone">${icon('phone')}</button></span>
      <button class="btn" data-a="device" data-dev="desktop">Back to computer view</button></div>
      <div class="dv-frame" style="width:${D.w}px;height:${D.h}px"></div>
      <div class="dv-tip">Changes you make here apply to ${dev === 'phone' ? 'phones' : 'tablets'} only, unless you choose “All screens” in the toolbar.</div>`;
    const f = document.createElement('iframe');
    f.dataset.vfDevice = dev;
    f.src = location.href;
    els.device.querySelector('.dv-frame').appendChild(f);
    els.device.style.display = 'flex';
    document.documentElement.style.setProperty('overflow', 'hidden', 'important');
    renderBar();
  }
  function closeDevice() {
    if (!S.deviceOpen) return;
    S.deviceOpen = null;
    els.device.style.display = 'none';
    els.device.innerHTML = '';
    document.documentElement.style.removeProperty('overflow');
    startListening();
    S.scope = scopeOptions()[0];
    renderBar();
  }
  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin || !e.data || e.data.vf !== 'exit-device') return;
    if (IS_TOP) closeDevice();
  });

  // ------------------------------------------------------------------ overlay loop
  let raf = 0;
  function place(box, r) {
    if (!r) { box.style.display = 'none'; return; }
    box.style.display = 'block';
    box.style.top = r.top + 'px'; box.style.left = r.left + 'px';
    box.style.width = r.width + 'px'; box.style.height = r.height + 'px';
  }
  function tick() {
    raf = 0;
    if (!S.active || S.deviceOpen) return;
    const sel = S.sel && S.sel.isConnected ? S.sel : null;
    if (S.sel && !sel) select(null);
    const sr = sel ? sel.getBoundingClientRect() : null;
    place(els.sel, sr);
    els.sel.querySelectorAll('.h').forEach((h) => { h.style.display = S.editing ? 'none' : 'block'; });
    const hv = S.hover && S.hover !== sel && S.hover.isConnected && !S.dragging ? S.hover : null;
    let hr = hv ? hv.getBoundingClientRect() : null;
    if (hr && hr.width < 1 && hr.height < 1) hr = null; // nothing visible to show
    place(els.hover, hr);
    if (hr) {
      els.lbl.style.display = 'block';
      els.lbl.textContent = `${friendly(hv.tagName.toLowerCase())} · ${Math.round(hr.width)}×${Math.round(hr.height)}${isTextLeaf(hv) ? ' · double-click to type' : ''}`;
      els.lbl.style.top = (hr.top > 26 ? hr.top - 24 : hr.bottom + 4) + 'px';
      els.lbl.style.left = Math.max(4, Math.min(hr.left, innerWidth - 280)) + 'px';
    } else els.lbl.style.display = 'none';
    if (sr && els.tb.style.display !== 'none') {
      const tw = els.tb.offsetWidth, th = els.tb.offsetHeight;
      let top = sr.top - th - 12;
      if (top < 8) top = sr.bottom + 12;
      if (top + th > innerHeight - 80) top = Math.max(8, Math.min(sr.top + 8, innerHeight - th - 80));
      const left = Math.max(8, Math.min(sr.left + sr.width / 2 - tw / 2, innerWidth - tw - 8));
      els.tb.style.top = top + 'px';
      els.tb.style.left = left + 'px';
      placePopover();
    }
    // layout problem outlines
    const want = S.sheet === 'problems' ? S.problems : S.marqPick ? S.marqPick : S.multi.filter((x) => x !== sel && x.isConnected);
    while (els.probs.children.length < want.length) { const d = document.createElement('div'); d.className = 'box prob'; els.probs.appendChild(d); }
    for (const d of els.probs.children) d.className = 'box ' + (S.sheet === 'problems' ? 'prob' : 'msel');
    els.sel.querySelectorAll('.h').forEach((h) => { if (S.multi.length > 1) h.style.display = 'none'; });
    [...els.probs.children].forEach((d, i) => place(d, want[i] ? want[i].getBoundingClientRect() : null));
    raf = requestAnimationFrame(tick);
  }
  function loop() { if (!raf) raf = requestAnimationFrame(tick); }

  // ------------------------------------------------------------------ selection & editing
  function select(el) {
    if (S.editing) commitEdit();
    if (el && el.closest && el.closest('[data-vf-clone]')) { toast('This is a preview copy. Fix it in code first, then you can edit it.'); return; }
    S.multi = [];
    S.sel = el || null;
    S.hover = null;
    closePop();
    renderToolbar();
    loop();
  }
  function startEdit(el) {
    if (!isTextLeaf(el)) { toast('Select the exact text first. Use Layers in the ⋯ menu to move between parts.'); return; }
    pushHist(el, null);
    if (!isDirect(el)) getChange(el, true, 'all'); // remember the original words before typing
    S.editing = el;
    S.editBefore = el.textContent;
    closePop();
    el.setAttribute('contenteditable', 'plaintext-only');
    el.focus();
    const r = document.createRange();
    r.selectNodeContents(el);
    const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    el.addEventListener('keydown', editKeys);
    el.addEventListener('blur', commitEdit, { once: true });
  }
  function editKeys(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.blur(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); e.currentTarget.textContent = S.editBefore; e.currentTarget.blur(); }
  }
  function commitEdit() {
    const el = S.editing;
    if (!el) return;
    S.editing = null;
    el.removeAttribute('contenteditable');
    el.removeEventListener('keydown', editKeys);
    if (el.textContent === S.editBefore) {
      const last = S.hist[S.hist.length - 1];
      if (last && last.el === el) S.hist.pop();
      const c = getChange(el, false, 'all');
      if (c) dropIfEmpty(el, c);
      renderBar();
      return;
    }
    setText(el, el.textContent);
  }

  // resize handles
  function onHandleDown(e) {
    if (e.target.closest && e.target.closest('[data-grip]')) { startMoveDrag(e); return; }
    const h = e.target.closest && e.target.closest('[data-h]');
    if (!h || !S.sel) return;
    e.preventDefault();
    const el = S.sel;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    pushHist(el, null);
    getChange(el, true, S.scope); // remember the size before dragging
    S.dragging = { el, corner: h.dataset.h, x: e.clientX, y: e.clientY, w: r.width, h: r.height, fs: parseFloat(cs.fontSize), kind: kindOf(el) };
    addEventListener('pointermove', onDrag, true);
    addEventListener('pointerup', endDrag, true);
  }
  function onDrag(e) {
    const d = S.dragging;
    if (!d) return;
    const sx = d.corner.includes('e') ? 1 : -1;
    const sy = d.corner.includes('s') ? 1 : -1;
    const dx = (e.clientX - d.x) * sx, dy = (e.clientY - d.y) * sy;
    if (d.kind === 'text') {
      const scale = Math.max(0.2, (d.w + dx) / d.w);
      d.el.style.setProperty('font-size', Math.max(6, Math.round(d.fs * scale)) + 'px', 'important');
    } else if (d.kind === 'image') {
      const w = Math.max(16, Math.round(d.w + dx));
      d.el.style.setProperty('width', w + 'px', 'important');
      d.el.style.setProperty('height', Math.round(d.h * (w / d.w)) + 'px', 'important');
    } else {
      d.el.style.setProperty('width', Math.max(16, Math.round(d.w + dx)) + 'px', 'important');
      d.el.style.setProperty('height', Math.max(8, Math.round(d.h + dy)) + 'px', 'important');
    }
  }
  function endDrag() {
    const d = S.dragging;
    S.dragging = null;
    removeEventListener('pointermove', onDrag, true);
    removeEventListener('pointerup', endDrag, true);
    if (!d) return;
    const props = d.kind === 'text' ? ['font-size'] : ['width', 'height'];
    for (const p of props) { const v = d.el.style.getPropertyValue(p); if (v) setProp(d.el, p, v); }
    const c = getChange(d.el, false, S.scope);
    if (c) { dropIfEmpty(d.el, c); changed(); }
    renderToolbar();
  }

  // ------------------------------------------------------------------ UI events
  function toggleProp(prop, on, off) {
    const el = S.sel;
    pushHist(el, null);
    setProp(el, prop, on);
    renderToolbar();
    void off;
  }
  async function onUiClick(e) {
    const t = e.target.closest('button, [data-layer]');
    if (!t) return;
    const a = t.dataset.a;
    const el = S.sel;
    const card = t.closest('.cc');
    const c = card && S.changes.find((x) => x.id === card.dataset.id);
    if (t.dataset.layer !== undefined) { select(S.layerEls[+t.dataset.layer]); return; }
    switch (a) {
      case 'parent': if (el && el.parentElement && el.parentElement !== document.documentElement) select(el.parentElement); return;
      case 'pop': openPop(t.dataset.pop, t.dataset.prop, t.dataset.anchor); return;
      case 'size': {
        const cur = parseFloat(getComputedStyle(el).fontSize);
        pushHist(el, 'font-size');
        setProp(el, 'font-size', Math.max(1, Math.round(cur) + +t.dataset.d) + 'px');
        const inp = els.tb.querySelector('[data-size]');
        if (inp) inp.value = px(getComputedStyle(el).fontSize);
        return;
      }
      case 'bold': { const w = parseInt(getComputedStyle(el).fontWeight, 10); toggleProp('font-weight', w >= 600 ? '400' : '700'); return; }
      case 'italic': toggleProp('font-style', getComputedStyle(el).fontStyle === 'italic' ? 'normal' : 'italic'); return;
      case 'underline': toggleProp('text-decoration-line', getComputedStyle(el).textDecorationLine.includes('underline') ? 'none' : 'underline'); return;
      case 'align': {
        const cur = getComputedStyle(el).textAlign;
        const order = ['left', 'center', 'right'];
        const i = order.indexOf(cur === 'start' ? 'left' : cur === 'end' ? 'right' : cur);
        toggleProp('text-align', order[(i + 1) % order.length]);
        return;
      }
      case 'font': {
        const f = t.dataset.font;
        pushHist(el, null);
        const google = GOOGLE_FONTS.includes(f);
        if (google) ensureFontLoaded(fontUrl(f));
        setProp(el, 'font-family', /\s/.test(f) || google ? `'${f}', ${SERIF_FONTS.has(f) ? 'serif' : 'sans-serif'}` : f);
        const ch = getChange(el, false, S.scope);
        if (ch) { ch.fontLink = google ? fontUrl(f) : null; save(); }
        closePop(); renderToolbar();
        return;
      }
      case 'setcolor': {
        const prop = S.popover && S.popover.prop || 'color';
        pushHist(el, prop);
        setProp(el, prop, t.dataset.v);
        renderToolbar();
        return;
      }
      case 'hexapply': {
        const v = els.pop.querySelector('[data-colorhex]').value.trim();
        if (!/^#?[0-9a-f]{3,8}$/i.test(v)) { toast('Type a colour like #e12454'); return; }
        pushHist(el, S.popover.prop);
        setProp(el, S.popover.prop, v.startsWith('#') ? v : '#' + v);
        renderToolbar();
        return;
      }
      case 'radius': pushHist(el, 'border-radius'); setProp(el, 'border-radius', t.dataset.v + 'px'); renderPopover(); return;
      case 'linkfill': { const i = els.pop.querySelector('[data-linkurl]'); i.value = t.dataset.v; i.focus(); return; }
      case 'linksave': {
        const link = el.closest('a');
        if (!link) return;
        const url = els.pop.querySelector('[data-linkurl]').value.trim();
        const nt = els.pop.querySelector('[data-linknew]').checked;
        pushHist(link, null);
        setAttr(link, 'href', url || null);
        if (nt !== (link.getAttribute('target') === '_blank')) {
          setAttr(link, 'target', nt ? '_blank' : null);
          if (nt) setAttr(link, 'rel', 'noopener');
        }
        closePop(); toast('Link updated'); return;
      }
      case 'altsave': pushHist(el, null); setAttr(el, 'alt', els.pop.querySelector('[data-alt]').value.trim()); closePop(); toast('Image description saved'); return;
      case 'replace': els.file.value = ''; els.file.click(); return;
      case 'scope': S.scope = t.dataset.v; closePop(); renderToolbar(); return;
      case 'openadd': closePop(); if (S.sheet === 'add') closeSheet(); else { S.sheet = 'add'; renderBar(); renderSheet(); } return;
      case 'opentheme': closePop(); if (S.sheet === 'theme') closeSheet(); else { S.sheet = 'theme'; renderBar(); renderSheet(); } return;
      case 'addwhere': S.addWhere = t.dataset.v; renderSheet(); return;
      case 'addblock': addBlock(t.dataset.kind, t.dataset.id); return;
      case 'group': closePop(); groupSel(); return;
      case 'ungroup': closePop(); ungroupSel(); return;
      case 'similar': selectSimilar(); return;
      case 'clearmulti': S.multi = []; renderToolbar(); loop(); return;
      case 'layout': case 'alignv': case 'justifyv': case 'widthv': case 'hideon': layoutAction(a, t.dataset.v); return;
      case 'move': moveSel(+t.dataset.d); return;
      case 'duplicate': closePop(); duplicateSel(); return;
      case 'delete': closePop(); deleteSel(); return;
      case 'reset': closePop(); resetEl(el); return;
      case 'undo': undo(); return;
      case 'check': runCheck(); return;
      case 'off': deactivate(); return;
      case 'device': if (t.dataset.dev === 'desktop') closeDevice(); else openDevice(t.dataset.dev); return;
      case 'exitdevice': window.top.postMessage({ vf: 'exit-device' }, location.origin); return;
      case 'sheet': if (S.sheet === 'changes') closeSheet(); else openSheet(); return;
      case 'closesheet': closeSheet(); return;
      case 'pickprob': select(S.problems[+t.dataset.i]); S.problems[+t.dataset.i].scrollIntoView({ block: 'center', behavior: 'smooth' }); return;
      case 'pick': { const pe = c && bindEl(c); if (pe) { pe.scrollIntoView({ block: 'center', behavior: 'smooth' }); select(pe); } else toast('It is not on the page right now.'); return; }
      case 'revert': if (c) revert(c); return;
      case 'others': if (c) { c._others = !c._others; if (!c.cands && S.connected) locateOne(c); renderSheet(); } return;
      case 'open': { const loc = c && (c.fixed && c.result && c.result.file ? c.result : bestCand(c)); if (loc) openInEditor(c, loc); return; }
      case 'opencand': if (c) openInEditor(c, c.cands[+t.dataset.i]); return;
      case 'usecand': if (c) fixAt(c, c.cands[+t.dataset.i]); return;
      case 'fix': if (c) fixChanges([c]); return;
      case 'fixall': fixChanges(S.changes.filter((x) => !x.fixed)); return;
      case 'copyone': if (c) { await copyText(buildPrompt([c])); flash('Prompt copied. Paste it into your AI tool.'); } return;
      case 'prompt': {
        const list = S.changes.filter((x) => !x.fixed);
        await copyText(buildPrompt(list.length ? list : S.changes));
        flash('Prompt copied. Paste it into Cursor, Claude, Lovable, Bolt or any AI tool.');
        return;
      }
      case 'css': { const css = buildCss(S.changes); if (!css) { flash('No style changes to copy.', false); return; } await copyText(css); flash('CSS copied.'); return; }
      case 'cleardone': {
        for (const x of S.changes.filter((y) => y.fixed)) { const xe = bindEl(x); if (xe) unapplyEl(xe, x, true); const m = xe && changeMap.get(xe); if (m) m.delete(x.scope); }
        S.changes = S.changes.filter((y) => !y.fixed);
        changed(); return;
      }
    }
  }
  function onUiInput(e) {
    const t = e.target;
    const el = S.sel;
    if (t.hasAttribute('data-fontsearch')) {
      const q = t.value.trim().toLowerCase();
      els.pop.querySelectorAll('.fi').forEach((b) => { b.style.display = b.dataset.font.toLowerCase().includes(q) ? '' : 'none'; });
      return;
    }
    if (t.hasAttribute('data-themecolor')) { setTheme('color', t.dataset.themecolor, t.value); return; }
    if (!el) return;
    if (t.hasAttribute('data-size')) {
      if (t.value === '') return;
      pushHist(el, 'font-size');
      setProp(el, 'font-size', t.value + 'px');
      return;
    }
    if (t.hasAttribute('data-colorpick')) {
      pushHist(el, S.popover.prop);
      setProp(el, S.popover.prop, t.value);
      const hx = els.pop.querySelector('[data-colorhex]'); if (hx) hx.value = t.value;
      return;
    }
    const prop = t.dataset.p;
    if (!prop) return;
    let v = t.value.trim();
    if (v === '') return;
    if (t.dataset.unit && /^-?[\d.]+$/.test(v)) v += t.dataset.unit;
    if (t.dataset.scale) v = String(parseFloat(v) / +t.dataset.scale);
    pushHist(el, prop);
    setProp(el, prop, v);
    for (const o of els.pop.querySelectorAll(`[data-p="${prop}"]`)) if (o !== t) o.value = t.value;
  }
  function onUiChange(e) {
    const t = e.target;
    if (t.hasAttribute('data-themecolor')) { setTheme('color', t.dataset.themecolor, t.value); renderSheet(); return; }
    if (t.hasAttribute('data-themefont')) { setTheme('font', t.dataset.themefont, t.value); renderSheet(); return; }
    if (e.target.hasAttribute('data-colorpick')) renderToolbar();
  }
  function onUiKey(e) {
    if (e.key === 'Enter' && e.target.hasAttribute && e.target.hasAttribute('data-linkurl')) els.pop.querySelector('[data-a="linksave"]').click();
    if (e.key === 'Enter' && e.target.hasAttribute && e.target.hasAttribute('data-alt')) els.pop.querySelector('[data-a="altsave"]').click();
    if (e.key === 'Enter' && e.target.hasAttribute && e.target.hasAttribute('data-colorhex')) els.pop.querySelector('[data-a="hexapply"]').click();
  }
  function onUiHover(e) {
    const t = e.target.closest && e.target.closest('[data-layer]');
    if (t && S.layerEls) { S.hover = S.layerEls[+t.dataset.layer]; loop(); }
  }

  function onFilePicked() {
    const f = els.file.files && els.file.files[0];
    const el = S.sel;
    if (!f || !el) return;
    if (f.size > 8 * 1024 * 1024) { toast('That image is over 8 MB. Please pick a smaller one.'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      pushHist(el, null);
      if (isDirect(el)) {
        el.removeAttribute('srcset');
        el.setAttribute('src', reader.result);
        el.dataset.vfAssetName = f.name;
        const ins = newOwner(el); if (ins) { ins.result = null; ins.fixed = false; }
        changed(); toast(`Image replaced with ${f.name}.`);
        return;
      }
      const c = getChange(el, true, 'all');
      c.asset = { name: f.name, dataUrl: reader.result };
      el.removeAttribute('srcset');
      el.setAttribute('src', reader.result);
      c.attrs.src = { from: c.origAttrs.src, to: '(new image)' };
      c.result = null; c.fixed = false;
      changed();
      toast(`Image replaced with ${f.name}. “Fix in code” will save it into your project.`);
    };
    reader.readAsDataURL(f);
  }

  // ------------------------------------------------------------------ send to code
  function payload(c) {
    if (c.kind === 'insert') { refreshKind(c); return { insert: c.insert, assets: c.assets }; }
    if (c.kind === 'group') { refreshKind(c); return { group: { ...c.group, moveTo: c.moveTo || null } }; }
    if (c.kind === 'theme') return { theme: c.theme };
    const dom = { ...(c.dom || {}) };
    delete dom.moveTo; delete dom.unwrap;
    return { props: c.props, text: c.text, attrs: c.asset ? Object.fromEntries(Object.entries(c.attrs).filter(([k]) => k !== 'src')) : c.attrs,
      dom, asset: c.asset, fontLink: c.fontLink, scope: c.scope, tailwind: c.usesTw ? c.tailwind : [] };
  }
  // One change can need two code edits: first the structure (move / ungroup), then the edits.
  function workItems(c) {
    const items = [];
    const d = c.dom || {};
    // Moves keep the order they were made in (several items dragged together).
    if (!c.kind && (d.moveTo || d.unwrap)) items.push({ order: 1, seq: (d.moveTo && d.moveTo.seq) || 0, change: { dom: d.moveTo ? { moveTo: d.moveTo } : { unwrap: true } } });
    const p = payload(c);
    const hasEdits = c.kind || c.text || Object.keys(c.props).length || Object.keys(c.attrs).length || c.asset || d.delete || d.duplicate || d.move;
    if (hasEdits) items.push({ order: c.kind === 'theme' ? 4 : c.kind ? 0 : d.delete ? 3 : 2, seq: 0, change: p });
    return items.map((x) => ({ ...x, c, descriptor: c.descriptor }));
  }
  async function locateOne(c) {
    if (c.kind === 'theme') return;
    c._loading = true;
    renderSheet();
    const r = await bg({ type: 'vf:locate', descriptor: c.descriptor });
    c._loading = false;
    if (r.error) c.locateError = r.error; else { c.cands = r.candidates || []; c.locateError = null; }
    renderSheet();
  }
  async function fixChanges(list) {
    if (!list.length) return;
    if (!S.connected) { flash('Connect your code editor first (click the V icon in Chrome’s toolbar).', false); return; }
    list.forEach((c) => { c._busy = true; });
    renderSheet();
    saveNow();
    const work = list.flatMap(workItems).sort((a, b) => a.order - b.order || a.seq - b.seq);
    const r = await bg({ type: 'vf:fix', key: KEY, ids: work.map((w) => w.c.id), items: work.map((w) => ({ descriptor: w.descriptor, change: w.change })) });
    const merged = new Map();
    work.forEach((w, i) => {
      const res = (r.results && r.results[i]) || { error: r.error || 'No answer from the editor' };
      const m = merged.get(w.c) || { applied: [], manual: [], ok: true };
      m.applied.push(...(res.applied || []));
      m.manual.push(...(res.manual || []));
      if (res.error) m.error = res.error;
      if (res.notFound) m.notFound = true;
      if (res.unsure) { m.unsure = true; m.candidates = res.candidates; }
      if (!(res.applied && res.applied.length) || res.error) m.ok = false;
      for (const k of ['file', 'relPath', 'line', 'port']) if (res[k] !== undefined) m[k] = res[k];
      merged.set(w.c, m);
    });
    let ok = 0;
    list.forEach((c) => {
      c._busy = false;
      const res = merged.get(c) || { error: 'Nothing to send for this change' };
      c.result = res;
      if (res.ok && !res.error && !res.notFound && !res.unsure) { c.fixed = true; ok++; }
      if (res.unsure) { c.cands = res.candidates; c._others = true; }
    });
    saveNow();
    renderSheet();
    renderBar();
    if (ok) flash(`${ok} change${ok > 1 ? 's' : ''} fixed in your code.${list.length > ok ? ' Check the ones that still need you.' : ''}`);
  }
  async function fixAt(c, cand) {
    c._busy = true;
    renderSheet();
    saveNow();
    const r = await bg({ type: 'vf:apply', key: KEY, ids: [c.id], port: cand.port, file: cand.file, line: cand.line, kind: cand.kind, descriptor: c.descriptor, change: payload(c) });
    c._busy = false;
    c.result = r;
    if (r.applied && r.applied.length && !r.error) c.fixed = true;
    saveNow();
    renderSheet();
    renderBar();
  }
  async function openInEditor(c, loc) {
    const r = await bg({ type: 'vf:open', port: loc.port, file: loc.file, line: loc.line, descriptor: c.descriptor });
    if (r.error) flash(r.error, false); else flash('Opened in your code editor.');
  }
  async function refreshConnection() {
    const r = await bg({ type: 'vf:status' });
    S.editors = r.editors || [];
    S.connected = S.editors.length > 0;
    S.badToken = !!r.badToken;
    S.hasToken = r.hasToken !== false;
    renderBar();
    if (S.sheet === 'changes') renderSheet();
  }

  // ------------------------------------------------------------------ design mode
  const isGroupBox = (el) => !!(el && el.hasAttribute && el.hasAttribute('data-vf-group'));
  const isDirect = (el) => isNew(el) || isGroupBox(el);
  const newId = () => Math.random().toString(36).slice(2, 10);
  function newOwner(el) {
    return S.changes.find((c) => (c.kind === 'insert' && (c._nodes || []).some((n) => n.contains(el))) || (c.kind === 'group' && c._wrapper === el)) || null;
  }
  function descOf(el) {
    const m = changeMap.get(el);
    if (m) for (const c of m.values()) if (c.descriptor) return c.descriptor;
    return describe(el);
  }
  function kindBase(kind, label, descriptor) {
    return { id: newId(), kind, label, scope: 'all', props: {}, attrs: {}, dom: {}, text: null, tailwind: [], usesTw: false,
      descriptor: descriptor || { tag: kind, classes: [], components: [] }, cands: null, result: null, fixed: false };
  }

  // Colours for new elements: the most colourful site colour becomes the brand colour.
  function siteColors() {
    if (S.colors) return S.colors;
    const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
    const sat = (h) => { const c = rgb(h); const mx = Math.max(...c), mn = Math.min(...c); return mx ? (mx - mn) / mx : 0; };
    const lum = (h) => { const [r, g, b] = rgb(h); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const pal = S.palette.filter((h) => /^#[0-9a-f]{6}$/.test(h));
    const brand = pal.find((h) => sat(h) > 0.45 && lum(h) > 0.12 && lum(h) < 0.8) || '#7c5cff';
    const dark = pal.filter((h) => sat(h) < 0.5 && lum(h) < 0.25)[0] || '#111827';
    S.colors = { brand, dark, muted: '#6b7280', tint: brand + '1a', soft: '#f9fafb' };
    return S.colors;
  }

  // ----- turn new elements into code (HTML or JSX, Tailwind when the site uses it)
  const VOIDS = /^(img|br|hr|input|meta|link|source|area|col|embed|track|wbr)$/;
  function styleOf(el) {
    const m = {};
    for (let i = 0; i < el.style.length; i++) { const p = el.style[i]; m[p] = el.style.getPropertyValue(p); }
    return m;
  }
  function attrsOf(el, jsx, assets) {
    const parts = [];
    let cls = classList(el).filter((c) => !c.startsWith('vf-'));
    let st = styleOf(el);
    if (S.siteTw && Object.keys(st).length) { const r = TW.fromInline(st, S.colorMap); cls = [...cls, ...r.classes]; st = r.rest; }
    const JSXN = { for: 'htmlFor', tabindex: 'tabIndex', readonly: 'readOnly', maxlength: 'maxLength', rowspan: 'rowSpan', colspan: 'colSpan', autocomplete: 'autoComplete' };
    for (const a of el.attributes) {
      const n = a.name;
      if (n === 'class' || n === 'style' || n.startsWith('data-vf') || n === 'contenteditable') continue;
      if (jsx && /^on/.test(n)) continue;
      let v = a.value;
      if (n === 'src' && v.startsWith('data:')) {
        const token = `__VF_ASSET_${assets.length}__`;
        assets.push({ token, name: el.dataset.vfAssetName || 'image.png', dataUrl: v });
        v = token;
      }
      const name = jsx ? (JSXN[n] || n) : n;
      if (jsx && /^(rows|cols|tabindex|maxlength)$/.test(n) && /^\d+$/.test(v)) { parts.push(`${name}={${v}}`); continue; }
      parts.push(v === '' && !jsx ? name : `${name}="${v.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"`);
    }
    if (cls.length) parts.unshift(`${jsx ? 'className' : 'class'}="${cls.join(' ')}"`);
    const rest = Object.entries(st);
    if (rest.length) {
      parts.push(jsx
        ? `style={{ ${rest.map(([p, v]) => `${p.startsWith('--') ? `'${p}'` : p.replace(/-([a-z])/g, (m, ch) => ch.toUpperCase())}: ${JSON.stringify(v)}`).join(', ')} }}`
        : `style="${rest.map(([p, v]) => `${p}: ${v}`).join('; ')}"`);
    }
    return parts.length ? ' ' + parts.join(' ') : '';
  }
  function escText(t, jsx) {
    if (jsx) return /[{}<>]/.test(t) ? `{${JSON.stringify(t)}}` : t;
    return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function ser(node, jsx, ind, assets) {
    if (node.nodeType === 3) { const t = node.nodeValue.replace(/\s+/g, ' ').trim(); return t ? ind + escText(t, jsx) : ''; }
    if (node.nodeType !== 1 || isOurs(node)) return '';
    const tag = node.tagName.toLowerCase();
    const open = `<${tag}${attrsOf(node, jsx, assets)}`;
    if (VOIDS.test(tag)) return `${ind}${open} />`;
    const kids = [...node.childNodes].map((k) => ser(k, jsx, ind + '  ', assets)).filter(Boolean);
    if (!kids.length) return `${ind}${open}></${tag}>`;
    if (node.childNodes.length === 1 && node.firstChild.nodeType === 3) return `${ind}${open}>${kids[0].trim()}</${tag}>`;
    return `${ind}${open}>\n${kids.join('\n')}\n${ind}</${tag}>`;
  }
  function serialize(nodes, jsx) {
    const assets = [];
    const text = nodes.map((n) => ser(n, jsx, '', assets)).filter(Boolean).join('\n');
    return { text, assets };
  }
  function openTag(el, jsx) { return `<${el.tagName.toLowerCase()}${attrsOf(el, jsx, [])}>`; }

  // ----- where new things go
  function anchorOf(node) {
    const skip = (x) => isNew(x) || isOurs(x) || x.hasAttribute('data-vf-clone') || /^(SCRIPT|STYLE|TEMPLATE)$/.test(x.tagName);
    let p = node.previousElementSibling;
    while (p && skip(p)) p = p.previousElementSibling;
    if (p) return { where: 'after', el: p };
    let n = node.nextElementSibling;
    while (n && skip(n)) n = n.nextElementSibling;
    if (n) return { where: 'before', el: n };
    return { where: 'inside', el: node.parentElement };
  }
  // The page section an element belongs to (hero, features, footer...).
  function sectionOf(el) {
    const start = el;
    for (let x = el; x && x !== document.body; x = x.parentElement) {
      if (/^(SECTION|HEADER|FOOTER|NAV|ARTICLE|ASIDE)$/.test(x.tagName) && !isNew(x.parentElement)) return x;
    }
    // No section tags: climb to the child of the box that stacks the page's blocks.
    el = start;
    while (el && el.parentElement && el.parentElement !== document.body && el.parentElement.tagName !== 'MAIN') {
      const p = el.parentElement;
      const wide = [...p.children].filter((k) => !isOurs(k) && k.getBoundingClientRect().width >= p.getBoundingClientRect().width * 0.8);
      if (wide.length >= 3) return el;
      el = p;
    }
    return el;
  }
  function pageEnd() {
    const real = (b) => [...b.children].filter((k) => !isOurs(k) && !/^(SCRIPT|STYLE|LINK|NOSCRIPT|TEMPLATE)$/.test(k.tagName));
    let box = document.querySelector('main') || document.body;
    // React/Vue apps put the whole page in one wrapper (#root > div): go inside it.
    while (real(box).length === 1 && /^(DIV|MAIN)$/.test(real(box)[0].tagName)) box = real(box)[0];
    const kids = real(box);
    const foot = kids.find((k) => k.tagName === 'FOOTER');
    if (foot) return { el: foot, where: 'before' };
    if (kids.length) return { el: kids[kids.length - 1], where: 'after' };
    return { el: box, where: 'inside' };
  }

  // Write new elements with the site's real colours (so classes like bg-brand-500 are
  // used), not with a theme preview that is still waiting to be sent to code.
  function withoutThemePreview(nodes, fn) {
    const undo = [];
    for (const t of S.changes) {
      if (t.kind !== 'theme') continue;
      for (const [el, p, prev, prio] of t._affected || []) {
        if (!nodes.some((n) => n.contains(el))) continue;
        undo.push([el, p, el.style.getPropertyValue(p), el.style.getPropertyPriority(p)]);
        if (prev) el.style.setProperty(p, prev, prio); else el.style.removeProperty(p);
      }
    }
    try { return fn(); } finally { for (const [el, p, v, pr] of undo) el.style.setProperty(p, v, pr); }
  }
  function refreshKind(c) {
    if (c.kind === 'insert') {
      const nodes = (c._nodes || []).filter((n) => n.isConnected);
      if (!nodes.length) return;
      nodes.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
      c._nodes = nodes;
      const a = anchorOf(nodes[0]);
      withoutThemePreview(nodes, () => {
        const html = serialize(nodes, false);
        c.insert = { where: a.where, label: c.label, html: html.text, jsx: serialize(nodes, true).text };
        c.assets = html.assets;
        c.restoreHtml = nodes.map((n) => n.outerHTML).join('');
      });
      c.descriptor = descOf(a.el);
      c.anchorSel = cssPath(a.el);
    } else if (c.kind === 'group' && c._wrapper) {
      withoutThemePreview([c._wrapper], () => {
        c.group = { count: c.count, open: { html: openTag(c._wrapper, false), jsx: openTag(c._wrapper, true) } };
        c.wrapperStyle = c._wrapper.getAttribute('style') || '';
      });
    }
  }
  function placeNodes(nodes, anchor, where) {
    if (where === 'before') anchor.before(...nodes);
    else if (where === 'inside') anchor.append(...nodes);
    else anchor.after(...nodes);
  }
  function restoreKind(c) {
    upgrade(c);
    if (c.kind === 'insert') {
      let anchor = null;
      try { anchor = document.querySelector(c.anchorSel); } catch { /* ignore */ }
      if (!anchor || !c.restoreHtml) { c.missing = true; return; }
      const t = document.createElement('template');
      t.innerHTML = c.restoreHtml;
      c._nodes = [...t.content.children];
      placeNodes(c._nodes, anchor, (c.insert && c.insert.where) || 'after');
    } else if (c.kind === 'group') {
      let first = null;
      try { first = document.querySelector(c.restoreSel); } catch { /* ignore */ }
      if (!first) { c.missing = true; return; }
      const members = [first];
      while (members.length < c.count && members[members.length - 1].nextElementSibling) members.push(members[members.length - 1].nextElementSibling);
      c._wrapper = makeGroupBox(members, c.wrapperStyle);
    } else if (c.kind === 'theme') {
      applyThemePreview(c);
    }
  }
  function revertKind(c) {
    if (c.kind === 'insert') (c._nodes || []).forEach((n) => n.remove());
    else if (c.kind === 'group' && c._wrapper) { const w = c._wrapper; while (w.firstChild) w.before(w.firstChild); w.remove(); }
    else if (c.kind === 'theme') {
      for (const [el, p, prev, prio] of c._affected || []) { if (prev) el.style.setProperty(p, prev, prio); else el.style.removeProperty(p); }
      c._affected = [];
    }
  }

  // ----- add elements and sections
  function addBlock(kind, id) {
    const list = kind === 'section' ? VFBlocks.SECTIONS : VFBlocks.ELEMENTS;
    const b = list.find((x) => x.id === id);
    if (!b) return;
    scanSite();
    const t = document.createElement('template');
    t.innerHTML = b.html(siteColors()).trim();
    const nodes = [...t.content.children];
    let anchor, where = S.addWhere;
    if (S.sel && S.sel.isConnected) {
      anchor = kind === 'section' ? sectionOf(S.sel) : S.sel;
      if (kind === 'section' && where === 'inside') where = 'after';
      if (where === 'inside' && (isTextLeaf(anchor) || /^(IMG|INPUT|BR|HR|TEXTAREA|SELECT|svg)$/i.test(anchor.tagName))) where = 'after';
    } else { const e = pageEnd(); anchor = e.el; where = e.where; }
    const owner = newOwner(anchor);
    if (!owner) nodes.forEach((n) => n.setAttribute('data-vf-new', ''));
    placeNodes(nodes, anchor, where);
    if (owner && owner.kind === 'insert' && owner._nodes.includes(anchor) && where !== 'inside') {
      nodes.forEach((n) => n.setAttribute('data-vf-new', ''));
      owner._nodes.push(...nodes);
      owner.result = null; owner.fixed = false;
      pushCustom(() => { nodes.forEach((n) => n.remove()); owner._nodes = owner._nodes.filter((n) => n.isConnected); });
    } else if (owner) {
      owner.result = null; owner.fixed = false;
      pushCustom(() => nodes.forEach((n) => n.remove()));
    } else {
      const c = kindBase('insert', b.label);
      c._nodes = nodes;
      S.changes.push(c);
      pushCustom(() => revert(c, true));
    }
    closeSheet();
    select(nodes[0]);
    nodes[0].scrollIntoView({ block: 'center', behavior: 'smooth' });
    changed();
    toast(`${b.label} added. Double-click text to change it, then Send to code.`);
  }

  // ----- select many, group, ungroup
  function toggleMulti(el) {
    if (!S.sel) { select(el); return; }
    if (!S.multi.length) S.multi = [S.sel];
    if (S.multi.includes(el)) {
      S.multi = S.multi.filter((x) => x !== el);
      if (el === S.sel) S.sel = S.multi[0] || null;
    } else { S.multi.push(el); }
    if (S.multi.length < 2) S.multi = [];
    closePop();
    renderToolbar();
    loop();
  }
  function selectSimilar() {
    const el = S.sel;
    if (!el) return;
    const cls = typeof el.className === 'string' ? el.className.trim() : '';
    const all = [...document.querySelectorAll(el.tagName)].filter((x) => !isOurs(x) && !x.hasAttribute('data-vf-clone') && (typeof x.className === 'string' ? x.className.trim() : '') === cls && x.getBoundingClientRect().width > 0);
    if (all.length < 2) { toast('There is nothing else like this on the page.'); return; }
    S.multi = all;
    closePop(); renderToolbar(); loop();
    toast(`Selected ${all.length}. Your changes now apply to all of them.`);
  }
  function makeGroupBox(members, style) {
    const w = document.createElement('div');
    w.setAttribute('data-vf-group', '');
    if (style) w.setAttribute('style', style);
    members[0].before(w);
    members.forEach((m) => w.appendChild(m));
    return w;
  }
  function groupSel() {
    const list = (S.multi.length > 1 ? S.multi : []).filter((x) => x.isConnected);
    if (list.length < 2) { toast('Shift+click two or more items that sit next to each other, then Group.'); return; }
    if (list.some(isDirect)) { toast('Send new items to code first, then group them.'); return; }
    const parent = list[0].parentElement;
    if (list.some((x) => x.parentElement !== parent)) { toast('Group items that sit side by side in the same box.'); return; }
    const kids = [...parent.children].filter((k) => !isOurs(k));
    const idx = list.map((x) => kids.indexOf(x)).sort((a, b) => a - b);
    if (idx[idx.length - 1] - idx[0] !== idx.length - 1) { toast('Pick items that are next to each other, with nothing in between.'); return; }
    const members = idx.map((i) => kids[i]);
    const ps = getComputedStyle(parent);
    let style = '';
    if (/flex/.test(ps.display)) style = `display: flex; flex-direction: ${ps.flexDirection}; gap: ${ps.gap}; align-items: ${ps.alignItems};`;
    else if (/grid/.test(ps.display)) style = `display: grid; grid-template-columns: repeat(${members.length}, minmax(0, 1fr)); gap: ${ps.gap};`;
    const c = kindBase('group', 'Group', descOf(members[0]));
    c.count = members.length;
    c.restoreSel = cssPath(members[0]);
    c._wrapper = makeGroupBox(members, style);
    S.changes.push(c);
    pushCustom(() => revert(c, true));
    S.multi = [];
    select(c._wrapper);
    changed();
    toast(`Grouped ${members.length} items. Style or move them together.`);
  }
  function ungroupSel() {
    const el = S.sel;
    if (!el) return;
    if (isGroupBox(el)) { const c = newOwner(el); if (c) { revert(c); select(null); toast('Ungrouped.'); } return; }
    if (isNew(el) || !el.children.length || el === document.body) { toast('Select a box that holds other items to ungroup it.'); return; }
    const kids = [...el.childNodes];
    const c = getChange(el, true, 'all');
    el.before(...kids);
    el.style.setProperty('display', 'none', 'important');
    c.dom.unwrap = true;
    c.result = null; c.fixed = false;
    pushCustom(() => { el.append(...kids); restoreInline(el, c, 'display'); delete c.dom.unwrap; dropIfEmpty(el, c); });
    select(null);
    changed();
    toast('Ungrouped: the box is removed and its contents stay. Ctrl+Z to undo.');
  }

  // ----- drag and drop
  function startMoveDrag(e) {
    const el = S.sel;
    if (!el) return;
    e.preventDefault();
    // Everything selected moves together, in page order (like Canva).
    const list = (S.multi.length > 1 ? S.multi.filter((x) => x.isConnected) : [el])
      .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    S.moving = {
      el, els: list, target: null, where: null,
      prev: list.map((x) => [x, x.style.getPropertyValue('opacity'), x.style.getPropertyValue('pointer-events')]),
    };
    for (const x of list) { x.style.setProperty('opacity', '0.45', 'important'); x.style.setProperty('pointer-events', 'none', 'important'); }
    closePop();
    addEventListener('pointermove', onMoveDrag, true);
    addEventListener('pointerup', endMoveDrag, true);
  }
  function onMoveDrag(e) {
    const m = S.moving;
    if (!m) return;
    let t = document.elementFromPoint(e.clientX, e.clientY);
    while (t && t !== document.body && getComputedStyle(t).display === 'inline' && t.parentElement) t = t.parentElement;
    const line = els.drop;
    if (!t || isOurs(t) || t === document.body || t === document.documentElement || m.els.some((x) => x.contains(t))) { m.target = null; line.style.display = 'none'; return; }
    const r = t.getBoundingClientRect();
    const ps = t.parentElement ? getComputedStyle(t.parentElement) : null;
    const row = ps && ((/flex/.test(ps.display) && !/column/.test(ps.flexDirection)) || (/grid/.test(ps.display) && r.width < t.parentElement.getBoundingClientRect().width * 0.9));
    const empty = !t.children.length && !isTextLeaf(t) && !/^(IMG|INPUT|BR|HR|svg)$/i.test(t.tagName) && r.height > 24;
    m.where = empty ? 'inside' : row ? (e.clientX < r.left + r.width / 2 ? 'before' : 'after') : (e.clientY < r.top + r.height / 2 ? 'before' : 'after');
    m.target = t;
    line.style.display = 'block';
    if (m.where === 'inside') Object.assign(line.style, { top: r.top + 'px', left: r.left + 'px', width: r.width + 'px', height: r.height + 'px', background: 'rgba(124,92,255,.15)' });
    else if (row) Object.assign(line.style, { top: r.top + 'px', left: (m.where === 'before' ? r.left - 2 : r.right - 2) + 'px', width: '4px', height: r.height + 'px', background: '' });
    else Object.assign(line.style, { top: (m.where === 'before' ? r.top - 2 : r.bottom - 2) + 'px', left: r.left + 'px', width: r.width + 'px', height: '4px', background: '' });
  }
  function endMoveDrag() {
    const m = S.moving;
    S.moving = null;
    removeEventListener('pointermove', onMoveDrag, true);
    removeEventListener('pointerup', endMoveDrag, true);
    els.drop.style.display = 'none';
    if (!m) return;
    for (const [x, op, pe] of m.prev) {
      if (op) x.style.setProperty('opacity', op); else x.style.removeProperty('opacity');
      if (pe) x.style.setProperty('pointer-events', pe); else x.style.removeProperty('pointer-events');
    }
    const t = m.target;
    if (!t) return;
    const insideNew = isDirect(t) || !!(t.closest && t.closest('[data-vf-new],[data-vf-group]'));
    if (m.els.some((x) => !isDirect(x)) && insideNew) { toast('Drop it next to something that is already on your site.'); return; }
    // Undo: put every item back where it was.
    const spots = m.els.map((x) => [x, x.parentNode, x.nextSibling]);
    const before = m.els.map((x) => { const c = isGroupBox(x) ? newOwner(x) : getChange(x, false, 'all'); return [x, c, c ? JSON.stringify(isGroupBox(x) ? c.moveTo || null : c.dom.moveTo || null) : null]; });
    pushCustom(() => {
      for (const [x, p, n] of spots.slice().reverse()) if (p && p.isConnected) p.insertBefore(x, n && n.parentNode === p ? n : null);
      for (const [x, c, was] of before) {
        if (!c) { const nc = getChange(x, false, 'all'); if (nc) { delete nc.dom.moveTo; dropIfEmpty(x, nc); } continue; }
        const v = was === null || was === 'null' ? null : JSON.parse(was);
        if (isGroupBox(x)) { if (v) c.moveTo = v; else delete c.moveTo; } else { if (v) c.dom.moveTo = v; else delete c.dom.moveTo; dropIfEmpty(x, c); }
      }
    });
    // Move them on the page: the first goes to the drop spot, the rest follow it.
    placeNodes([m.els[0]], t, m.where);
    for (let i = 1; i < m.els.length; i++) m.els[i - 1].after(m.els[i]);
    // Record each move for the code, in order.
    const seq = Date.now();
    m.els.forEach((x, i) => {
      const target = i === 0 ? t : m.els[i - 1];
      const where = i === 0 ? m.where : 'after';
      const mv = { where, target: descOf(target), name: elName(descOf(target)), seq: seq + i };
      if (isGroupBox(x)) { const g = newOwner(x); if (g) { g.moveTo = mv; g.result = null; g.fixed = false; } return; }
      if (isNew(x)) return; // new elements are placed by their position anyway
      const c = getChange(x, true, 'all');
      c.dom.moveTo = mv;
      delete c.dom.move;
      c.result = null; c.fixed = false;
    });
    changed();
    renderToolbar();
  }

  // ----- site-wide theme
  const THEME_PROPS = ['color', 'background-color', 'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color', 'fill', 'stroke', 'outline-color', 'text-decoration-color'];
  function applyThemePreview(c) {
    c._affected = [];
    const th = c.theme;
    let n = 0;
    for (const el of document.querySelectorAll('body *')) {
      if (n++ > 8000) break;
      if (isOurs(el)) continue;
      const cs = getComputedStyle(el);
      if (th.type === 'color') {
        for (const p of THEME_PROPS) {
          const v = cs.getPropertyValue(p);
          if (!v || isTransparent(v)) continue;
          const hx = hex(v).toLowerCase();
          if (hx.slice(0, 7) !== th.from) continue;
          c._affected.push([el, p, el.style.getPropertyValue(p), el.style.getPropertyPriority(p)]);
          el.style.setProperty(p, th.to + hx.slice(7), 'important'); // keep see-through tints see-through
        }
        // Gradients (e.g. a brand gradient button) contain the colour inside background-image.
        const bgi = cs.backgroundImage;
        if (bgi && bgi.includes('gradient')) {
          const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
          const [r, g, b] = rgb(th.from);
          const [r2, g2, b2] = rgb(th.to);
          const re = new RegExp(`rgb(a?)\\(${r},\\s*${g},\\s*${b}`, 'g');
          if (re.test(bgi)) {
            c._affected.push([el, 'background-image', el.style.getPropertyValue('background-image'), el.style.getPropertyPriority('background-image')]);
            el.style.setProperty('background-image', bgi.replace(re, `rgb$1(${r2}, ${g2}, ${b2}`), 'important');
          }
        }
      } else if (fontName(cs) === th.from) {
        c._affected.push([el, 'font-family', el.style.getPropertyValue('font-family'), el.style.getPropertyPriority('font-family')]);
        el.style.setProperty('font-family', `'${th.to}', ${SERIF_FONTS.has(th.to) ? 'serif' : 'sans-serif'}`, 'important');
      }
    }
    if (th.link) ensureFontLoaded(th.link);
  }
  function setTheme(type, from, to) {
    let c = S.changes.find((x) => x.kind === 'theme' && x.theme.type === type && x.theme.from === from);
    if (c) revertKind(c);
    if (!to || to.toLowerCase() === from.toLowerCase()) { if (c) S.changes = S.changes.filter((x) => x !== c); changed(); return; }
    if (!c) {
      c = kindBase('theme', type === 'color' ? 'Site colour' : 'Site font', { tag: 'theme', classes: [], components: [] });
      S.changes.push(c);
      const cc = c;
      pushCustom(() => revert(cc, true));
    }
    const tokens = type === 'color' ? [...new Set([S.colorMap.color && S.colorMap.color[from], S.colorMap['background-color'] && S.colorMap['background-color'][from]].filter(Boolean))] : [];
    c.theme = { type, from, to, tokens, link: type === 'font' && GOOGLE_FONTS.includes(to) ? fontUrl(to) : null };
    c.result = null; c.fixed = false;
    applyThemePreview(c);
    changed();
  }
  function renderTheme() {
    scanSite();
    const colorRow = (h) => {
      const ch = S.changes.find((x) => x.kind === 'theme' && x.theme.type === 'color' && x.theme.from === h);
      return `<div class="trow"><span class="cB" style="background:${h}"></span><code>${h}</code>${ch ? `<span class="mut">→</span><span class="cB" style="background:${esc(ch.theme.to)}"></span><code>${esc(ch.theme.to)}</code>` : ''}<span class="grow"></span><input type="color" data-themecolor="${h}" value="${ch ? esc(ch.theme.to) : h}" title="Pick a new colour for every place that uses ${h}"></div>`;
    };
    const fontRow = (f) => {
      const ch = S.changes.find((x) => x.kind === 'theme' && x.theme.type === 'font' && x.theme.from === f);
      return `<div class="trow"><span style="font-family:'${esc(f)}';font-size:15px">${esc(f)}</span><span class="grow"></span><select data-themefont="${esc(f)}"><option value="">Keep</option>${GOOGLE_FONTS.concat(BASIC_FONTS).filter((x) => x !== f).map((x) => `<option${ch && ch.theme.to === x ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></div>`;
    };
    els.sheet.innerHTML = `<div class="sh-h"><b>Site theme</b><span class="mut">Change a colour or font everywhere at once</span><button class="ib" data-a="closesheet">${icon('x')}</button></div>
      <div class="sh-list"><div class="sub">Colours on your site</div>${[...new Set(S.palette.map((h) => {
        const ch = S.changes.find((x) => x.kind === 'theme' && x.theme.type === 'color' && x.theme.to.toLowerCase() === h);
        return ch ? ch.theme.from : h; // show the original colour of anything already changed
      }))].slice(0, 12).map(colorRow).join('')}
      <div class="sub">Fonts on your site</div>${(S.pageFonts.length ? S.pageFonts : ['System font']).filter((f) => f !== 'System font').map(fontRow).join('') || '<div class="mut">Your site uses the browser’s default font.</div>'}</div>
      <div class="sh-f"><span class="mut grow" style="align-self:center">Your changes show on the page now. Put them in your code from Send to code.</span><button class="btn primary" data-a="sheet">${icon('code', 14)} Send to code</button></div>`;
    els.sheet.style.display = 'flex';
  }

  // ----- add panel
  function renderAdd() {
    const target = S.sel && S.sel.isConnected ? `${friendly(S.sel.tagName.toLowerCase())}${directText(S.sel) ? ` “${esc(trunc(directText(S.sel), 24))}”` : ''}` : '';
    const canInside = S.sel && !isTextLeaf(S.sel) && !/^(IMG|INPUT|BR|HR)$/i.test(S.sel.tagName);
    const seg = ['before', 'after', 'inside'].map((w) => `<button class="ib${S.addWhere === w ? ' on' : ''}" data-a="addwhere" data-v="${w}"${w === 'inside' && !canInside ? ' disabled' : ''}>${{ before: 'Above', after: 'Below', inside: 'Inside' }[w]}</button>`).join('');
    const tile = (b, kind) => `<button class="tile" data-a="addblock" data-kind="${kind}" data-id="${b.id}"><span class="glyph">${esc(b.icon || '▦')}</span>${esc(b.label)}</button>`;
    els.sheet.innerHTML = `<div class="sh-h"><b>Add</b><span class="mut">${target ? `next to ${target}` : 'at the end of the page'}</span>${target ? `<span class="seg">${seg}</span>` : ''}<button class="ib" data-a="closesheet">${icon('x')}</button></div>
      <div class="sh-list"><div class="sub">Elements</div><div class="tiles">${VFBlocks.ELEMENTS.map((b) => tile(b, 'element')).join('')}</div>
      <div class="sub">Ready-made sections${target ? ' (added after this section)' : ''}</div><div class="tiles">${VFBlocks.SECTIONS.map((b) => tile({ ...b, icon: '▤' }, 'section')).join('')}</div></div>`;
    els.sheet.style.display = 'flex';
  }

  // ----- layout popover
  function layoutPopover(cs) {
    const chip = (a, v, label, on) => `<button class="chip${on ? ' on' : ''}" data-a="${a}" data-v="${v}">${label}</button>`;
    const dir = /flex/.test(cs.display) ? (/column/.test(cs.flexDirection) ? 'col' : 'row') : /grid/.test(cs.display) ? 'grid' + (cs.gridTemplateColumns.split(' ').filter(Boolean).length) : '';
    const hidden = (scope) => { const ch = getChange(S.sel, false, scope); return ch && ch.props.display && ch.props.display.to === 'none'; };
    return `<h4>Layout</h4>
      <div class="sub">Arrange what is inside</div><div class="chips">${chip('layout', 'col', 'Stack', dir === 'col')}${chip('layout', 'row', 'Row', dir === 'row')}${chip('layout', 'grid2', '2 columns', dir === 'grid2')}${chip('layout', 'grid3', '3 columns', dir === 'grid3')}${chip('layout', 'grid4', '4 columns', dir === 'grid4')}</div>
      <div class="sub">Line up</div><div class="chips">${['flex-start', 'center', 'flex-end', 'stretch'].map((v) => chip('alignv', v, { 'flex-start': 'Start', center: 'Middle', 'flex-end': 'End', stretch: 'Fill' }[v], cs.alignItems === v || (v === 'flex-start' && cs.alignItems === 'start'))).join('')}</div>
      <div class="sub">Spread</div><div class="chips">${['flex-start', 'center', 'flex-end', 'space-between'].map((v) => chip('justifyv', v, { 'flex-start': 'Start', center: 'Centre', 'flex-end': 'End', 'space-between': 'Spread out' }[v], cs.justifyContent === v)).join('')}</div>
      <div class="row"><span class="mut" style="width:60px">Gap</span><input type="number" min="0" data-p="gap" data-unit="px" value="${px(cs.gap) || 0}" style="width:80px"></div>
      <div class="sub">Width</div><div class="chips">${chip('widthv', 'auto', 'Auto')}${chip('widthv', 'full', 'Full width')}${chip('widthv', 'page', 'Page width, centred')}</div>
      <div class="sub">Show on</div><div class="chips">${chip('hideon', 'mobile', 'Hide on phones', hidden('mobile'))}${chip('hideon', 'desktop', 'Hide on computers', hidden('desktop'))}${chip('hideon', 'none', 'Show everywhere')}</div>`;
  }
  function layoutAction(a, v) {
    const el = S.sel;
    pushHist(el, null);
    if (a === 'layout') {
      if (v === 'row' || v === 'col') { setProp(el, 'display', 'flex'); setProp(el, 'flex-direction', v === 'row' ? 'row' : 'column'); if (v === 'row') setProp(el, 'flex-wrap', 'wrap'); }
      else { setProp(el, 'display', 'grid'); setProp(el, 'grid-template-columns', `repeat(${v.slice(4)}, minmax(0, 1fr))`); }
      const gap = parseFloat(getComputedStyle(el).gap);
      if (!gap) setProp(el, 'gap', '16px');
    } else if (a === 'alignv') setProp(el, 'align-items', v);
    else if (a === 'justifyv') setProp(el, 'justify-content', v);
    else if (a === 'widthv') {
      if (v === 'auto') { setProp(el, 'width', 'auto'); setProp(el, 'max-width', 'none'); }
      else if (v === 'full') { setProp(el, 'width', '100%'); setProp(el, 'max-width', 'none'); }
      else { setProp(el, 'width', '100%'); setProp(el, 'max-width', '1200px'); setProp(el, 'margin-left', 'auto'); setProp(el, 'margin-right', 'auto'); }
    } else if (a === 'hideon') {
      if (v === 'none') { setProp(el, 'display', '', 'mobile'); setProp(el, 'display', '', 'desktop'); }
      else { setProp(el, 'display', 'none', v); toast(v === 'mobile' ? 'Hidden on phones. Check it in the phone view.' : 'Will be hidden on computers once fixed in code.'); }
    }
    renderPopover();
  }

  // ------------------------------------------------------------------ page events
  function onMove(e) {
    if (!S.active || S.dragging || inUi(e)) return;
    const el = e.target;
    if (!(el instanceof Element) || el === S.hover) return;
    S.hover = el;
    loop();
  }
  function block(e) {
    if (!S.active || inUi(e)) return;
    if (S.editing && S.editing.contains(e.target)) return;
    if (e.type === 'pointerdown' && e.button === 0 && !S.moving && !S.dragging) startMarquee(e);
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
  }

  // ----- Canva-style drag-select: press and drag across the page to select items
  function startMarquee(e) {
    S.marq = { x: e.clientX, y: e.clientY, sx: scrollX, sy: scrollY, on: false, shift: e.shiftKey };
    addEventListener('pointermove', onMarquee, true);
    addEventListener('pointerup', endMarquee, true);
  }
  function marqRect(e, m = S.marq) {
    const x0 = m.x - (scrollX - m.sx), y0 = m.y - (scrollY - m.sy);
    return { left: Math.min(x0, e.clientX), top: Math.min(y0, e.clientY), right: Math.max(x0, e.clientX), bottom: Math.max(y0, e.clientY) };
  }
  function onMarquee(e) {
    const m = S.marq;
    if (!m) return;
    if (!m.on && Math.hypot(e.clientX - m.x, e.clientY - m.y) < 8) return;
    m.on = true;
    S.hover = null;
    const r = marqRect(e);
    Object.assign(els.marq.style, { display: 'block', left: r.left + 'px', top: r.top + 'px', width: (r.right - r.left) + 'px', height: (r.bottom - r.top) + 'px' });
    // Live preview: outline what will be selected.
    S.marqPick = itemsInside(r);
    loop();
  }
  function endMarquee(e) {
    const m = S.marq;
    S.marq = null;
    removeEventListener('pointermove', onMarquee, true);
    removeEventListener('pointerup', endMarquee, true);
    els.marq.style.display = 'none';
    if (!m || !m.on) { S.marqPick = null; return; }
    S.ignoreClick = true; // the click that follows this drag must not change the selection
    setTimeout(() => { S.ignoreClick = false; }, 400);
    let picked = itemsInside(marqRect(e, m));
    S.marqPick = null;
    if (m.shift && S.multi.length) picked = [...new Set([...S.multi, ...picked])];
    else if (m.shift && S.sel) picked = [...new Set([S.sel, ...picked])];
    if (!picked.length) { toast('Drag the box all the way around the items you want.'); loop(); return; }
    if (picked.length === 1) { select(picked[0]); return; }
    select(picked[0]);
    S.multi = picked;
    renderToolbar();
    loop();
    const parent = picked[0].parentElement;
    const same = picked.every((x) => x.parentElement === parent);
    toast(`${picked.length} selected. ${same ? 'Press Group (Ctrl+G) to put them in one box, or drag ✥ to move them together.' : 'They are in different boxes, so they can be edited and moved together but not grouped.'}`);
  }
  // The biggest items fully inside the box (not every little piece inside them).
  // What you actually see: for text, the area of the words (a centred heading's box
  // is often as wide as the page even though its words are short).
  function visibleRect(el) {
    if (isTextLeaf(el)) {
      try { const rg = document.createRange(); rg.selectNodeContents(el); const b = rg.getBoundingClientRect(); if (b.width && b.height) return b; } catch { /* fall back */ }
    }
    return el.getBoundingClientRect();
  }
  function itemsInside(r) {
    const inside = new Set();
    for (const el of document.body.querySelectorAll('*')) {
      if (isOurs(el) || /^(SCRIPT|STYLE|LINK|META|BR|TEMPLATE)$/.test(el.tagName)) continue;
      const b = visibleRect(el);
      if (b.width < 4 || b.height < 4) continue;
      if (b.left >= r.left - 2 && b.right <= r.right + 2 && b.top >= r.top - 2 && b.bottom <= r.bottom + 2) inside.add(el);
    }
    const list = [...inside].filter((el) => !inside.has(el.parentElement) && getComputedStyle(el).display !== 'contents');
    // Prefer siblings: if most picks share a parent, keep only those (that is what can be grouped).
    const counts = new Map();
    for (const el of list) counts.set(el.parentElement, (counts.get(el.parentElement) || 0) + 1);
    const [topParent, n] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0] || [];
    return n >= 2 && n >= list.length * 0.6 ? list.filter((el) => el.parentElement === topParent) : list;
  }

  function onClick(e) {
    if (!S.active || inUi(e)) return;
    if (S.editing && S.editing.contains(e.target)) return;
    block(e);
    if (S.ignoreClick) { S.ignoreClick = false; return; }
    if (S.popover) closePop();
    if (!(e.target instanceof Element)) return;
    if (e.shiftKey && S.sel) toggleMulti(e.target); else select(e.target);
  }
  function onDbl(e) {
    if (!S.active || inUi(e)) return;
    if (S.editing && S.editing.contains(e.target)) return;
    block(e);
    const el = e.target instanceof Element ? e.target : null;
    if (!el) return;
    if (el !== S.sel) select(el);
    if (kindOf(el) === 'image') { els.file.value = ''; els.file.click(); return; }
    startEdit(el);
  }
  function onKey(e) {
    if (!S.active || S.editing) return;
    const path = e.composedPath();
    const typing = path[0] && /^(INPUT|TEXTAREA|SELECT)$/.test(path[0].tagName || '');
    if (e.key === 'Escape') {
      e.preventDefault();
      if (typing && inUi(e)) { path[0].blur(); return; }
      if (S.popover) closePop();
      else if (S.sel) select(null);
      else if (S.sheet) closeSheet();
      else if (DEVICE) window.top.postMessage({ vf: 'exit-device' }, location.origin);
      else deactivate();
      return;
    }
    if (typing) return;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); undo(); return; }
    if (!S.sel) return;
    const k = e.key.toLowerCase();
    if (mod && k === 'g') { e.preventDefault(); if (e.shiftKey) ungroupSel(); else groupSel(); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteSel(); }
    else if (mod && k === 'd') { e.preventDefault(); duplicateSel(); }
    else if (mod && k === 'b') { e.preventDefault(); els.tb.querySelector('[data-a="bold"]')?.click(); }
    else if (mod && k === 'i') { e.preventDefault(); els.tb.querySelector('[data-a="italic"]')?.click(); }
    else if (mod && k === 'u') { e.preventDefault(); els.tb.querySelector('[data-a="underline"]')?.click(); }
    else if (e.altKey && e.key === 'ArrowUp') { e.preventDefault(); moveSel(-1); }
    else if (e.altKey && e.key === 'ArrowDown') { e.preventDefault(); moveSel(1); }
    else if (e.key === 'Enter') { e.preventDefault(); startEdit(S.sel); }
  }

  const BLOCKED = ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'contextmenu', 'submit', 'auxclick'];
  let listening = false;
  function startListening() {
    if (listening) return;
    listening = true;
    document.addEventListener('mousemove', onMove, true);
    document.addEventListener('click', onClick, true);
    document.addEventListener('dblclick', onDbl, true);
    for (const ev of BLOCKED) document.addEventListener(ev, block, true);
    document.addEventListener('keydown', onKey, true);
    addEventListener('resize', onResize);
    document.documentElement.style.cursor = 'default';
    loop();
  }
  function stopListening() {
    if (!listening) return;
    listening = false;
    document.removeEventListener('mousemove', onMove, true);
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('dblclick', onDbl, true);
    for (const ev of BLOCKED) document.removeEventListener(ev, block, true);
    document.removeEventListener('keydown', onKey, true);
    removeEventListener('resize', onResize);
    document.documentElement.style.cursor = '';
    els.hover.style.display = 'none';
    els.sel.style.display = 'none';
    els.lbl.style.display = 'none';
  }
  function onResize() {
    const opts = scopeOptions();
    if (!opts.includes(S.scope)) S.scope = opts[0];
    if (S.sel) renderToolbar();
  }

  function activate() {
    mount();
    if (S.active) return;
    S.active = true;
    S.scope = scopeOptions()[0];
    scanSite();
    for (const c of S.changes) if (c.usesTw) recompute(c);
    startListening();
    renderBar();
    refreshConnection();
    if (!S.tipShown) {
      S.tipShown = true;
      toast(DEVICE ? `${DEVICES[DEVICE].label} view: changes here apply to ${DEVICE === 'phone' ? 'phones' : 'tablets'} only.` : 'Click anything to edit it. Double-click text to type. Esc closes.');
    }
  }
  function deactivate() {
    if (!S.active) return;
    if (S.editing) commitEdit();
    closeDevice();
    S.active = false;
    select(null);
    closeSheet();
    stopListening();
    renderBar();
  }

  try {
    chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
      if (!IS_TOP) return false;
      if (msg && msg.type === 'vf:toggle') { S.active ? deactivate() : activate(); reply({ active: S.active }); }
      else if (msg && msg.type === 'vf:state') reply({ active: S.active, changes: S.changes.length });
      return false;
    });
  } catch { /* tests */ }

  // Developer switch: a page script (or test tool) can open the editor with
  //   document.dispatchEvent(new CustomEvent('visualfix:open'))
  // and a link ending in #visualfix opens it straight away.
  if (IS_TOP) {
    document.addEventListener('visualfix:open', () => activate());
    document.addEventListener('visualfix:close', () => deactivate());
  }
  restore().then(() => {
    if (DEVICE || (IS_TOP && /(^|[#&])visualfix\b/.test(location.hash.slice(1)))) activate();
  });
})();
