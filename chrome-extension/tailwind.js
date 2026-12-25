// Turns a visual CSS change into the Tailwind class change that produces it.
window.VFTailwind = (() => {
  const FONT_SIZE = { xs: 12, sm: 14, base: 16, lg: 18, xl: 20, '2xl': 24, '3xl': 30, '4xl': 36, '5xl': 48, '6xl': 60, '7xl': 72, '8xl': 96, '9xl': 128 };
  const FONT_WEIGHT = { thin: 100, extralight: 200, light: 300, normal: 400, medium: 500, semibold: 600, bold: 700, extrabold: 800, black: 900 };
  const COLOR_TOKEN = '(?:inherit|current|transparent|black|white|[a-z]+-\\d{2,3}(?:\\/\\d+)?|\\[(?:#|rgb|hsl|oklch|color|var)[^\\]]*\\])';

  let ctx2d = null;
  // Any CSS colour (oklch, hsl, named...) -> rgba() by painting one pixel.
  const anyToRgb = (v) => {
    try {
      if (!ctx2d) { const c = document.createElement('canvas'); c.width = c.height = 1; ctx2d = c.getContext('2d', { willReadFrequently: true }); }
      ctx2d.clearRect(0, 0, 1, 1);
      ctx2d.fillStyle = '#000';
      ctx2d.fillStyle = v;
      ctx2d.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx2d.getImageData(0, 0, 1, 1).data;
      return `rgba(${r}, ${g}, ${b}, ${Math.round((a / 255) * 100) / 100})`;
    } catch { return v; }
  };
  const toHex = (v) => {
    let m = /rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+%?))?\s*\)/.exec(v || '');
    if (!m && v && !/^#/.test(v) && v !== 'transparent') m = /rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+%?))?\s*\)/.exec(anyToRgb(v));
    if (!m) return v;
    const h = (n) => Number(n).toString(16).padStart(2, '0');
    let a = '';
    if (m[4] !== undefined) {
      const alpha = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
      if (alpha < 1) a = h(Math.round(alpha * 255));
    }
    return `#${h(m[1])}${h(m[2])}${h(m[3])}${a}`;
  };
  const num = (v) => parseFloat(v);
  const arb = (v) => String(v).trim().replace(/\s+/g, '_');

  function spacing(prefix) {
    return (v) => {
      if (v === 'auto') return `${prefix}-auto`;
      const n = num(v);
      if (Number.isNaN(n)) return `${prefix}-[${arb(v)}]`;
      const neg = n < 0 ? '-' : '';
      const q = Math.abs(n) / 4;
      // Steps that exist in both Tailwind v3 and v4.
      const SCALE = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 72, 80, 96];
      if (SCALE.includes(q)) return `${neg}${prefix}-${q}`;
      return `${neg}${prefix}-[${Math.abs(n)}px]`;
    };
  }

  const RULES = {
    'font-size': {
      re: /^text-(?:xs|sm|base|lg|[2-9]?xl|\[\d[^\]]*(?:px|rem|em)\])$/,
      make: (v) => {
        if (!/^-?[\d.]+px$/.test(String(v).trim())) return `text-[${arb(v)}]`; // clamp(), rem, ...
        const n = Math.round(num(v)); const k = Object.keys(FONT_SIZE).find((x) => FONT_SIZE[x] === n); return k ? `text-${k}` : `text-[${n}px]`;
      },
    },
    'font-weight': {
      re: /^font-(?:thin|extralight|light|normal|medium|semibold|bold|extrabold|black|\[\d+\])$/,
      make: (v) => { const n = parseInt(v, 10); const k = Object.keys(FONT_WEIGHT).find((x) => FONT_WEIGHT[x] === n); return k ? `font-${k}` : `font-[${n}]`; },
    },
    'font-style': { re: /^(?:italic|not-italic)$/, make: (v) => (v === 'italic' ? 'italic' : 'not-italic') },
    'text-decoration-line': { re: /^(?:underline|no-underline|line-through|overline)$/, make: (v) => (v.includes('underline') ? 'underline' : v.includes('line-through') ? 'line-through' : 'no-underline') },
    'text-align': { re: /^text-(?:left|center|right|justify|start|end)$/, make: (v) => `text-${v}` },
    'color': { re: new RegExp(`^text-${COLOR_TOKEN}$`), make: (v) => `text-[${toHex(v)}]` },
    'background-color': { re: new RegExp(`^bg-${COLOR_TOKEN}$`), make: (v) => (/^(transparent|rgba\(0, 0, 0, 0\))$/.test(v) ? 'bg-transparent' : `bg-[${toHex(v)}]`) },
    'font-family': { re: /^font-(?:sans|serif|mono|\[[^\]]+\])$/, make: (v) => `font-['${v.split(',')[0].replace(/["']/g, '').trim().replace(/\s+/g, '_')}']` },
    'line-height': { re: /^leading-(?:none|tight|snug|normal|relaxed|loose|\d+|\[[^\]]+\])$/, make: (v) => `leading-[${arb(v)}]` },
    'letter-spacing': { re: /^tracking-(?:tighter|tight|normal|wide|wider|widest|\[[^\]]+\])$/, make: (v) => `tracking-[${arb(v)}]` },
    'border-radius': { re: /^rounded(?:-(?:none|xs|sm|md|lg|xl|2xl|3xl|4xl|full|\[[^\]]+\]))?$/, make: (v) => (num(v) === 0 ? 'rounded-none' : num(v) >= 9999 ? 'rounded-full' : `rounded-[${arb(v)}]`) },
    'width': { re: /^w-\S+$/, make: (v) => (v === 'auto' ? 'w-auto' : v === '100%' ? 'w-full' : `w-[${arb(v)}]`) },
    'height': { re: /^h-\S+$/, make: (v) => (v === 'auto' ? 'h-auto' : v === '100%' ? 'h-full' : `h-[${arb(v)}]`) },
    'opacity': { re: /^opacity-\d+$/, make: (v) => { const n = Math.round(num(v) * 100); return [0, 5, 10, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90, 95, 100].includes(n) ? `opacity-${n}` : `opacity-[${num(v)}]`; } },
    'display': { re: /^(?:hidden|block|flex|inline|inline-block|inline-flex|grid|inline-grid|contents)$/, make: (v) => (v === 'none' ? 'hidden' : v) },
  };
  for (const [side, s] of [['top', 't'], ['right', 'r'], ['bottom', 'b'], ['left', 'l']]) {
    RULES[`padding-${side}`] = { re: new RegExp(`^p${s}-\\S+$`), make: spacing(`p${s}`) };
    RULES[`margin-${side}`] = { re: new RegExp(`^-?m${s}-\\S+$`), make: spacing(`m${s}`) };
  }
  // Shorthand classes that also set a side (p-4 sets padding-top, etc.).
  const SHORTHAND = {
    padding: (side) => new RegExp(`^p(?:${side === 'top' || side === 'bottom' ? 'y' : 'x'})?-\\S+$`),
    margin: (side) => new RegExp(`^-?m(?:${side === 'top' || side === 'bottom' ? 'y' : 'x'})?-\\S+$`),
  };

  RULES.gap = { re: /^gap-\S+$/, make: spacing('gap') };
  // Layout and decoration (used by Design mode and new elements).
  const pick = (map, prefix) => (v) => (map[v] ? map[v] : `${prefix}-[${arb(v)}]`);
  RULES['flex-direction'] = { re: /^flex-(?:row|col|row-reverse|col-reverse)$/, make: pick({ row: 'flex-row', column: 'flex-col', 'row-reverse': 'flex-row-reverse', 'column-reverse': 'flex-col-reverse' }, 'flex') };
  RULES['flex-wrap'] = { re: /^flex-(?:wrap|nowrap|wrap-reverse)$/, make: (v) => (v === 'wrap' ? 'flex-wrap' : v === 'nowrap' ? 'flex-nowrap' : 'flex-wrap-reverse') };
  RULES['align-items'] = { re: /^items-(?:start|end|center|baseline|stretch)$/, make: pick({ 'flex-start': 'items-start', start: 'items-start', 'flex-end': 'items-end', end: 'items-end', center: 'items-center', baseline: 'items-baseline', stretch: 'items-stretch', normal: 'items-stretch' }, 'items') };
  RULES['justify-content'] = { re: /^justify-(?:start|end|center|between|around|evenly|normal|stretch)$/, make: pick({ 'flex-start': 'justify-start', start: 'justify-start', 'flex-end': 'justify-end', end: 'justify-end', center: 'justify-center', 'space-between': 'justify-between', 'space-around': 'justify-around', 'space-evenly': 'justify-evenly', normal: 'justify-normal' }, 'justify') };
  RULES['grid-template-columns'] = {
    re: /^grid-cols-\S+$/,
    make: (v) => { const m = /^repeat\((\d+),\s*minmax\(0(?:px)?,\s*1fr\)\)$/.exec(String(v).trim()); return m ? `grid-cols-${m[1]}` : v === 'none' ? 'grid-cols-none' : `grid-cols-[${arb(v).replace(/,_/g, ',')}]`; },
  };
  RULES['max-width'] = { re: /^max-w-\S+$/, make: (v) => (v === 'none' ? 'max-w-none' : v === '100%' ? 'max-w-full' : `max-w-[${arb(v)}]`) };
  RULES['min-height'] = { re: /^min-h-\S+$/, make: (v) => (v === '100vh' ? 'min-h-screen' : `min-h-[${arb(v)}]`) };
  RULES['box-shadow'] = { re: /^shadow(?:-\S+)?$/, make: (v) => (v === 'none' ? 'shadow-none' : `shadow-[${arb(v).replace(/,_/g, ',')}]`) };
  RULES['text-transform'] = { re: /^(?:uppercase|lowercase|capitalize|normal-case)$/, make: (v) => (v === 'none' ? 'normal-case' : v) };
  RULES['object-fit'] = { re: /^object-(?:contain|cover|fill|none|scale-down)$/, make: (v) => `object-${v}` };
  RULES['list-style-type'] = { re: /^list-(?:none|disc|decimal)$/, make: (v) => `list-${v}` };

  // Turn a block of inline styles into Tailwind classes. Returns { classes, rest }
  // where rest holds the properties Tailwind has no rule for.
  // Browsers split shorthands (padding, margin, border-radius, gap) into four parts.
  // Put them back together so we write "py-4 px-6" instead of "pt-4 pr-6 pb-4 pl-6".
  const SHORT_RULES = {
    padding: spacing('p'), 'padding-x': spacing('px'), 'padding-y': spacing('py'),
    margin: spacing('m'), 'margin-x': spacing('mx'), 'margin-y': spacing('my'),
  };
  function collapse(st) {
    st = { ...st };
    const out = [];
    for (const kind of ['padding', 'margin']) {
      const [t, r, b, l] = ['top', 'right', 'bottom', 'left'].map((s) => st[`${kind}-${s}`]);
      if ([t, r, b, l].some((x) => x === undefined)) continue;
      ['top', 'right', 'bottom', 'left'].forEach((s) => delete st[`${kind}-${s}`]);
      const add = (p, v) => { if (!(kind === 'margin' && num(v) === 0 && v !== 'auto')) out.push(SHORT_RULES[p](v)); };
      if (t === r && r === b && b === l) { if (!(kind === 'margin' && num(t) === 0)) out.push(SHORT_RULES[kind](t)); }
      else if (t === b && l === r) { if (num(t) !== 0 || kind === 'padding') add(`${kind}-y`, t); if (num(l) !== 0 || l === 'auto' || kind === 'padding') add(`${kind}-x`, l); }
      else {
        for (const [s, v] of [['top', t], ['right', r], ['bottom', b], ['left', l]]) if (num(v) !== 0 || v === 'auto') out.push(RULES[`${kind}-${s}`].make(v));
      }
    }
    const corners = ['top-left', 'top-right', 'bottom-right', 'bottom-left'].map((c) => st[`border-${c}-radius`]);
    if (corners.every((x) => x !== undefined) && corners.every((x) => x === corners[0])) {
      corners.forEach((x, i) => delete st[`border-${['top-left', 'top-right', 'bottom-right', 'bottom-left'][i]}-radius`]);
      st['border-radius'] = corners[0];
    }
    if (st['row-gap'] !== undefined && st['row-gap'] === st['column-gap']) { st.gap = st['row-gap']; delete st['row-gap']; delete st['column-gap']; }
    return { st, out };
  }

  const RADIUS = { 2: 'rounded-sm', 4: 'rounded', 6: 'rounded-md', 8: 'rounded-lg', 12: 'rounded-xl', 16: 'rounded-2xl', 24: 'rounded-3xl' };

  function fromInline(styleMap, colorMap) {
    const { st, out } = collapse(styleMap);
    const classes = [...out];
    const rest = {};
    if (st['border-radius'] !== undefined) {
      const n = num(st['border-radius']);
      if (RADIUS[n] && /px$/.test(st['border-radius'])) { classes.push(RADIUS[n]); delete st['border-radius']; }
      else if (n >= 999) { classes.push('rounded-full'); delete st['border-radius']; }
    }
    for (const [p, v] of Object.entries(st)) {
      const out = suggest([], { [p]: { from: '', to: v } }, { colorMap });
      if (out.length) classes.push(...out.map((x) => x.to)); else rest[p] = v;
    }
    return { classes, rest };
  }

  const BPS = [['sm', 640], ['md', 768], ['lg', 1024], ['xl', 1280], ['2xl', 1536]];
  const BP_W = Object.fromEntries(BPS);
  const parse = (c) => { const parts = c.split(':'); const base = parts.pop(); return { variants: parts, base }; };
  const bpOnly = (v) => v.length === 0 || (v.length === 1 && BP_W[v[0]] !== undefined);

  const LOOKS_TW = /^(?:[a-z0-9-]+:)*-?(?:(?:m|p)[trblxyse]?-\S|text-|font-|bg-|flex$|grid$|grid-|w-|h-|min-|max-|rounded|leading-|tracking-|gap-|space-|items-|justify-|border|shadow|hidden$|block$|inline|absolute$|relative$|fixed$|top-|left-|right-|bottom-|z-|opacity-|overflow-|cursor-|transition|duration-|ease-|hover:|md:|lg:|sm:)/;

  function usesTailwind(classes) {
    return classes.filter((c) => LOOKS_TW.test(c)).length >= 2;
  }

  /**
   * classes: string[] currently on the element
   * props:   { 'font-size': { from, to }, ... }
   * opts:    { scope: 'all'|'mobile'|'tablet'|'desktop', width: viewport px,
   *            colorMap: { color: {hex: token}, 'background-color': {hex: token} } }
   * returns [{ prop, from, to, note }]  (from/to may carry md:/lg: prefixes)
   *
   * scope 'all'    → change the class that is active at the current width
   * scope 'mobile' → change the base class, and keep tablets/computers as they were (md:)
   * scope 'tablet' → change md:, keep computers as they were (lg:)
   * scope 'desktop'→ change lg:
   */
  function suggest(classes, props, opts = {}) {
    const scope = opts.scope || 'all';
    const width = opts.width || 1280;
    const colorMap = opts.colorMap || {};
    const out = [];
    for (const [prop, v] of Object.entries(props)) {
      const rule = RULES[prop];
      if (!rule || v.to === '' || v.to == null) continue;
      const make = (val) => {
        const map = colorMap[prop];
        const hx = toHex(val).toLowerCase();
        if (map && hx.length === 7) { const hit = map[hx]; if (hit) return (prop === 'color' ? 'text-' : 'bg-') + hit; } // see-through colours keep their exact value
        try { return rule.make(val); } catch { return null; }
      };
      const by = {}; // '' | 'sm' | 'md' ... -> class
      const others = [];
      for (const c of classes) {
        const { variants, base } = parse(c);
        if (!rule.re.test(base)) continue;
        if (bpOnly(variants)) { const k = variants[0] || ''; if (!by[k]) by[k] = c; } else others.push(c);
      }
      const to = make(v.to);
      if (!to) continue;
      const notes = [];
      const push = (from, toCls, note) => { if (from !== toCls) out.push({ prop, from: from || null, to: toCls, note: note || '' }); };
      const larger = (bp) => BPS.filter(([n, w]) => w > BP_W[bp]).some(([n]) => by[n]);

      if (scope === 'mobile') {
        push(by[''], to, notes.join('; '));
        if (!['md', 'lg', 'xl', '2xl'].some((p) => by[p])) {
          const keep = by[''] || make(v.from);
          if (keep && keep !== to) out.push({ prop, from: null, to: 'md:' + keep, note: 'keeps tablets and computers as they were' });
        }
      } else if (scope === 'tablet') {
        push(by.md, 'md:' + to);
        if (!larger('md')) {
          const keepBase = by.md ? parse(by.md).base : by[''] || make(v.from);
          if (keepBase && keepBase !== to) out.push({ prop, from: null, to: 'lg:' + keepBase, note: 'keeps computers as they were' });
        }
      } else if (scope === 'desktop') {
        push(by.lg, 'lg:' + to);
      } else {
        let active = '';
        for (const [n, w] of BPS) if (by[n] && width >= w) active = n;
        const from = by[active] || null;
        const toCls = active ? `${active}:${to}` : to;
        const rest = Object.entries(by).filter(([k]) => k !== active).map(([, c]) => c);
        if (rest.length) notes.push(`other screen sizes keep ${rest.join(', ')}`);
        if (others.length) notes.push(`also has ${others.join(', ')}`);
        const m = /^(padding|margin)-(top|right|bottom|left)$/.exec(prop);
        if (m && !from) {
          const sh = classes.find((c) => !c.includes(':') && SHORTHAND[m[1]](m[2]).test(c));
          if (sh) notes.push(`${to} will override ${sh} on that side`);
        }
        push(from, toCls, notes.join('; '));
      }
    }
    return out;
  }

  return { suggest, usesTailwind, toHex, BPS, fromInline };
})();
