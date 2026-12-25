'use strict';
// Small HTTP server on 127.0.0.1 that the Chrome extension talks to.
// No vscode imports here so it can be tested with plain Node.
const http = require('http');

const MAX_BODY = 20 * 1024 * 1024; // room for a replacement image

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) { reject(Object.assign(new Error('Body too large'), { status: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { reject(Object.assign(new Error('Invalid JSON'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}

/**
 * options = { getToken(): string, routes: { 'GET /ping': fn, 'POST /locate': fn, ... },
 *             allowAnyOrigin?: boolean (tests only) }
 */
function createServer(options) {
  return http.createServer(async (req, res) => {
    const origin = req.headers.origin || '';
    const send = (status, data) => {
      const headers = { 'content-type': 'application/json' };
      if (options.allowAnyOrigin && origin) {
        headers['access-control-allow-origin'] = origin;
        headers['access-control-allow-headers'] = 'content-type, x-vf-token';
      }
      res.writeHead(status, headers);
      res.end(JSON.stringify(data));
    };

    // Only the browser extension may talk to us: web pages send an http(s) Origin.
    const originOk = !origin || /^(chrome|moz|safari-web)-extension:\/\//.test(origin) || options.allowAnyOrigin;
    if (!originOk) return send(403, { error: 'Origin not allowed' });
    if (req.method === 'OPTIONS') return send(204, {});

    const token = options.getToken();
    if (!token || req.headers['x-vf-token'] !== token) return send(401, { error: 'Wrong pairing code' });

    const url = new URL(req.url, 'http://127.0.0.1');
    const handler = options.routes[`${req.method} ${url.pathname}`];
    if (!handler) return send(404, { error: 'Not found' });
    try {
      const body = req.method === 'POST' ? await readBody(req) : {};
      const data = await handler(body);
      send(200, data);
    } catch (err) {
      send(err.status || 500, { error: err.message || String(err) });
    }
  });
}

// Listen on the first free port in [base, base+span).
function listen(server, base, span = 10) {
  return new Promise((resolve, reject) => {
    let port = base;
    const tryPort = () => {
      server.once('error', (err) => {
        if (err.code === 'EADDRINUSE' && port < base + span - 1) { port++; tryPort(); }
        else reject(err);
      });
      server.listen(port, '127.0.0.1', () => resolve(port));
    };
    tryPort();
  });
}

module.exports = { createServer, listen };
