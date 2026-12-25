const $ = (id) => document.getElementById(id);
const send = (msg) => new Promise((r) => chrome.runtime.sendMessage(msg, (x) => r(chrome.runtime.lastError ? { error: chrome.runtime.lastError.message } : x)));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let tab = null;

async function refreshStatus() {
  const r = await send({ type: 'vf:status' });
  const el = $('status');
  if (r.error) { el.innerHTML = `<span class="err">${esc(r.error)}</span>`; return; }
  if (r.editors.length) {
    el.innerHTML = `<span class="ok">● Connected</span><ul>${r.editors.map((e) => `<li>${esc(e.editor)}: <b>${esc(e.workspace)}</b></li>`).join('')}</ul>`;
  } else if (r.badToken) {
    el.innerHTML = '<span class="err">● Editor found, but the pairing code is wrong.</span><div class="muted">Copy it again from your editor and save it below.</div>';
  } else if (!r.hasToken) {
    el.innerHTML = '<span class="muted">● Not paired yet.</span><div class="muted">Install the Visual Fix extension in your editor, then paste its pairing code below.</div>';
  } else {
    el.innerHTML = '<span class="muted">● No editor running.</span><div class="muted">Open your project in VS Code / Cursor / Antigravity. You can still edit and copy an AI prompt without it.</div>';
  }
}

async function refreshTab() {
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const url = tab && tab.url ? new URL(tab.url) : null;
  const ok = url && (url.protocol === 'file:' || /^(localhost|127\.0\.0\.1|.*\.localhost)$/.test(url.hostname));
  $('toggle').disabled = !ok;
  $('pageNote').textContent = ok ? 'Shortcut: Alt+Shift+E' : 'Open your site on localhost (e.g. http://localhost:5173) to use Visual Fix.';
  if (ok) {
    try {
      const s = await chrome.tabs.sendMessage(tab.id, { type: 'vf:state' });
      if (s && s.active) $('toggle').textContent = 'Stop editing';
    } catch { /* not injected yet */ }
  }
}

$('toggle').addEventListener('click', async () => {
  const r = await send({ type: 'vf:toggleActiveTab', tabId: tab && tab.id });
  if (r && r.error) { $('pageNote').textContent = r.error; return; }
  window.close();
});

$('save').addEventListener('click', async () => {
  const code = $('code').value.trim().toUpperCase();
  await chrome.storage.local.set({ vfToken: code });
  $('status').textContent = 'Checking…';
  refreshStatus();
});
$('code').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('save').click(); });

chrome.storage.local.get('vfToken').then(({ vfToken }) => { if (vfToken) $('code').value = vfToken; });
refreshTab();
refreshStatus();
