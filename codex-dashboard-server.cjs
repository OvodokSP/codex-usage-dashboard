'use strict';
// Static local dashboard host. Session logs are never served or read here.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const address = '127.0.0.1';
const port = 38473;
const file = path.join(__dirname, 'Статус_расхода_Codex.html');
const server = http.createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Dashboard-Server', 'benchlm-manual-1');
  if (req.headers.host !== `${address}:${port}`) { res.writeHead(400).end('Bad Host'); return; }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, {Allow:'GET, HEAD'}).end(); return; }
  if (req.url !== '/' && req.url !== '/dashboard.html') { res.writeHead(404).end('Not found'); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(503).end('Dashboard unavailable'); return; }
    res.writeHead(200, {'Content-Type':'text/html; charset=utf-8','Content-Length':data.length});
    if (req.method === 'HEAD') res.end(); else res.end(data);
  });
});
server.on('error', err => { console.error(err.message); process.exitCode = 1; });
server.listen(port, address, () => console.log(`Local dashboard: http://${address}:${port}/`));
