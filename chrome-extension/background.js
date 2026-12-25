// Visual Fix background worker: bridges the page to the code editor extension(s)
// running on 127.0.0.1 (VS Code, Cursor, Windsurf, Antigravity... one per window).
const PORTS = Array.from({ length: 10 }, (_, i) => 5179 + i);

async function token() {
  const { vfToken } = await chrome.storage.local.get('vfToken');
  return vfToken || '';
}

async function call(port, path, body, tok, timeout = 8000) {
  const res = await fetch(`http://127.0.0.1:${port}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'content-type': 'application/json', 'x-vf-token': tok },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(timeout),
  });
  let data = {};
  try { data = await res.json(); } catch { /* empty */ }
  return { status: res.status, data };
}

async function discover() {
  const tok = await token();
  const results = await Promise.all(PORTS.map((p) => call(p, '/ping', null, tok, 700).then((r) => ({ ...r, port: p })).catch(() => null)));
  const editors = results.filter((r) => r && r.status === 200).map((r) => ({ port: r.port, editor: r.data.editor, workspace: r.data.workspace, folders: r.data.folders }));
  const badToken = results.some((r) => r && r.status === 401);
  return { editors, badToken, hasToken: !!tok };
}

// Save fix results here as well as in the page: a live-reloading dev server can
// refresh the page before the page itself gets to save them.
async function recordResults(key, ids, results) {
  if (!key || !Array.isArray(ids)) return;
  try {
    const list = (await chrome.storage.local.get(key))[key];
    if (!Array.isArray(list)) return;
    ids.forEach((id, i) => {
      const c = list.find((x) => x.id === id);
      const res = results[i];
      if (!c || !res) return;
      c.result = res;
      if (res.applied && res.applied.length && !res.error) c.fixed = true;
    });
    await chrome.storage.local.set({ [key]: list, [key + ':w']: 'bg-' + Date.now() });
  } catch { /* ignore */ }
}

async function handle(msg) {
  switch (msg.type) {
    case 'vf:status':
      return discover();

    case 'vf:locate': {
      const { editors, badToken, hasToken } = await discover();
      if (!editors.length) {
        return { error: badToken ? 'Your editor is running but the pairing code is wrong. Open the Visual Fix popup and paste the code again.'
          : hasToken ? 'No code editor found. Open your project in VS Code / Cursor / Antigravity with the Visual Fix extension installed.'
          : 'Not paired yet. Click the Visual Fix icon in the toolbar and paste the pairing code from your editor.' };
      }
      const tok = await token();
      const lists = await Promise.all(editors.map((e) => call(e.port, '/locate', { descriptor: msg.descriptor }, tok, 15000)
        .then((r) => (r.data.candidates || []).map((c) => ({ ...c, port: e.port, editor: e.editor })))
        .catch(() => [])));
      const candidates = lists.flat().sort((a, b) => b.score - a.score);
      return { candidates };
    }

    case 'vf:fix': {
      // Let each connected editor find and fix what it can; pass the rest on.
      const { editors, badToken } = await discover();
      if (!editors.length) return { error: badToken ? 'The pairing code is wrong. Open the Visual Fix popup and paste it again.' : 'No code editor connected.' };
      const tok = await token();
      const results = new Array(msg.items.length).fill(null);
      let pending = msg.items.map((it, i) => ({ ...it, i }));
      for (const e of editors) {
        if (!pending.length) break;
        const r = await call(e.port, '/applyMany', { items: pending.map(({ i, ...it }) => it) }, tok, 60000).catch((err) => ({ status: 0, data: { error: String(err) } }));
        if (r.status !== 200) { if (editors.length === 1) return { error: r.data.error || `Editor answered ${r.status}` }; continue; }
        const next = [];
        r.data.results.forEach((res, k) => {
          const it = pending[k];
          if (res.notFound) { next.push(it); return; }
          if (res.candidates) res.candidates = res.candidates.map((c) => ({ ...c, port: e.port }));
          results[it.i] = { ...res, port: e.port };
        });
        pending = next;
      }
      for (const it of pending) results[it.i] = { notFound: true };
      await recordResults(msg.key, msg.ids, results);
      return { results };
    }

    case 'vf:open':
    case 'vf:apply': {
      const tok = await token();
      const path = msg.type === 'vf:open' ? '/open' : '/apply';
      const r = await call(msg.port, path, { file: msg.file, line: msg.line, kind: msg.kind, descriptor: msg.descriptor, change: msg.change }, tok, 15000);
      if (r.status !== 200) return { error: r.data.error || `Editor answered ${r.status}` };
      const out = { ...r.data, port: msg.port };
      if (msg.type === 'vf:apply') await recordResults(msg.key, msg.ids, [out]);
      return out;
    }

    case 'vf:toggleActiveTab':
      return toggleTab(msg.tabId);
  }
  return { error: 'Unknown message' };
}

async function ensureInjected(tabId) {
  try {
    await chrome.tabs.sendMessage(tabId, { type: 'vf:state' });
    return true;
  } catch {
    // The page was open before the extension was installed/reloaded.
    try {
      await chrome.scripting.executeScript({ target: { tabId }, files: ['tailwind.js', 'blocks.js', 'content.js'] });
      await chrome.scripting.executeScript({ target: { tabId }, files: ['page-probe.js'], world: 'MAIN' });
      return true;
    } catch (e) {
      return false;
    }
  }
}

async function toggleTab(tabId) {
  if (!tabId) {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    tabId = tab && tab.id;
  }
  if (!tabId) return { error: 'No active tab' };
  if (!(await ensureInjected(tabId))) return { error: 'Visual Fix only works on localhost, 127.0.0.1 and file:// pages.' };
  return chrome.tabs.sendMessage(tabId, { type: 'vf:toggle' });
}

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  handle(msg).then(reply, (e) => reply({ error: String(e && e.message ? e.message : e) }));
  return true; // async reply
});

chrome.commands.onCommand.addListener((cmd) => {
  if (cmd === 'toggle-editor') toggleTab();
});
