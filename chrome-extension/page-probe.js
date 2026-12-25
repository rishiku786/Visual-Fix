// Runs in the page's own JavaScript world so it can read framework debug info
// (React fiber, Vue component, Svelte meta). The content script asks for it by
// marking an element with data-vf-probe and firing a "vf-probe" event.
(() => {
  if (window.__vfProbe) return;
  window.__vfProbe = true;

  function nameOf(type) {
    if (!type) return null;
    if (typeof type === 'function') return type.displayName || type.name || null;
    if (typeof type === 'object') {
      if (type.displayName) return type.displayName;
      if (type.render) return type.render.displayName || type.render.name || null; // forwardRef
      if (type.type) return nameOf(type.type); // memo
    }
    return null;
  }

  function reactInfo(el) {
    const key = Object.keys(el).find((k) => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$'));
    if (!key) return null;
    const fiber = el[key];
    const components = [];
    let source = fiber._debugSource || null; // React <= 18 in dev mode
    let f = fiber.return;
    let guard = 0;
    while (f && guard++ < 60 && components.length < 6) {
      const n = nameOf(f.type);
      if (n && typeof f.type !== 'string' && !/^(Fragment|StrictMode|Suspense|Provider|Consumer)$/.test(n)) components.push(n);
      if (!source && f._debugSource && typeof f.type === 'string') source = f._debugSource;
      f = f.return;
    }
    return {
      framework: 'react',
      components,
      source: source ? { fileName: source.fileName, lineNumber: source.lineNumber, columnNumber: source.columnNumber } : null,
    };
  }

  function vueInfo(el) {
    let inst = el.__vueParentComponent || (el.__vue__ && el.__vue__.$) || null;
    if (!inst) return null;
    const components = [];
    let file = null;
    let guard = 0;
    while (inst && guard++ < 30 && components.length < 6) {
      const t = inst.type || {};
      const n = t.name || t.__name || (t.__file && t.__file.split(/[\\/]/).pop().replace(/\.vue$/, ''));
      if (n) components.push(n);
      if (!file && t.__file) file = t.__file;
      inst = inst.parent;
    }
    return { framework: 'vue', components, source: file ? { fileName: file } : null };
  }

  function svelteInfo(el) {
    const meta = el.__svelte_meta;
    if (!meta || !meta.loc) return null;
    return {
      framework: 'svelte',
      components: [],
      source: { fileName: meta.loc.file, lineNumber: (meta.loc.line || 0) + 1, columnNumber: meta.loc.column },
    };
  }

  function explicitInfo(el) {
    const v = el.getAttribute('data-vf-src') || el.getAttribute('data-source');
    if (!v) return null;
    const m = /^(.*?):(\d+)(?::(\d+))?$/.exec(v);
    if (!m) return null;
    return { framework: 'tagged', components: [], source: { fileName: m[1], lineNumber: +m[2], columnNumber: m[3] ? +m[3] : undefined } };
  }

  document.addEventListener('vf-probe', () => {
    const el = document.querySelector('[data-vf-probe]');
    if (!el) return;
    let info = null;
    try { info = explicitInfo(el) || reactInfo(el) || vueInfo(el) || svelteInfo(el); } catch (e) { info = null; }
    el.setAttribute('data-vf-info', JSON.stringify(info || {}));
  });
})();
