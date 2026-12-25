'use strict';
// Site-wide theme changes: swap one colour or one font everywhere in the project.

function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

const BUILTIN = /^(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}$/;
const TW_PREFIXES = 'text|bg|border|border-[trblxy]|from|via|to|ring|fill|stroke|outline|decoration|divide|placeholder|accent|caret|shadow';

/**
 * Replace a hex colour (and Tailwind classes that produce it, like bg-rose-600)
 * with a new hex colour. Returns { text, count }.
 */
function replaceColor(text, from, to, tokens = []) {
  let count = 0;
  const hex = from.toLowerCase();
  const short = /^#([0-9a-f])\1([0-9a-f])\2([0-9a-f])\3$/.exec(hex);
  const forms = [hex];
  if (short) forms.push(`#${short[1]}${short[2]}${short[3]}`);
  for (const f of forms) {
    text = text.replace(new RegExp(escapeRe(f) + '(?![0-9a-fA-F])', 'gi'), () => { count++; return to; });
  }
  for (const tok of tokens) {
    if (!tok || /^\[/.test(tok)) continue;
    // Only Tailwind's built-in colours (amber-600…). Your own colours (brand-500)
    // are defined in the config/CSS, which was just updated above.
    if (!BUILTIN.test(tok)) continue;
    const re = new RegExp(`(^|[\\s"'\`:])(${TW_PREFIXES})-${escapeRe(tok)}(?=$|[\\s"'\`/])`, 'g');
    text = text.replace(re, (m, pre, p) => { count++; return `${pre}${p}-[${to}]`; });
  }
  return { text, count };
}

/** Replace a font family name in CSS, configs and markup. Returns { text, count }. */
function replaceFont(text, from, to) {
  let count = 0;
  const name = escapeRe(from);
  text = text.replace(new RegExp(`(["'])${name}\\1`, 'g'), (m, q) => { count++; return `${q}${to}${q}`; });
  text = text.replace(new RegExp(`(font-family\\s*:\\s*)${name}(?=\\s*[,;}])`, 'g'), (m, pre) => { count++; return `${pre}'${to}'`; });
  text = text.replace(new RegExp(`font-\\[['"]?${from.replace(/\s+/g, '_').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['"]?\\]`, 'g'), () => { count++; return `font-['${to.replace(/\s+/g, '_')}']`; });
  return { text, count };
}

module.exports = { replaceColor, replaceFont };
