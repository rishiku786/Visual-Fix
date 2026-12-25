'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { createServer, listen } = require('../src/server');

test('server checks pairing code and origin', async () => {
  const server = createServer({
    getToken: () => 'ABC12345',
    routes: { 'GET /ping': async () => ({ ok: true }), 'POST /echo': async (b) => b },
  });
  const port = await listen(server, 5299, 5);
  const url = (p) => `http://127.0.0.1:${port}${p}`;
  try {
    let r = await fetch(url('/ping'));
    assert.strictEqual(r.status, 401);

    r = await fetch(url('/ping'), { headers: { 'x-vf-token': 'ABC12345', origin: 'http://evil.example' } });
    assert.strictEqual(r.status, 403);

    r = await fetch(url('/ping'), { headers: { 'x-vf-token': 'ABC12345', origin: 'chrome-extension://abcdef' } });
    assert.strictEqual(r.status, 200);
    assert.deepStrictEqual(await r.json(), { ok: true });

    r = await fetch(url('/echo'), { method: 'POST', headers: { 'x-vf-token': 'ABC12345', 'content-type': 'application/json' }, body: '{"a":1}' });
    assert.deepStrictEqual(await r.json(), { a: 1 });
  } finally {
    server.close();
  }
});
