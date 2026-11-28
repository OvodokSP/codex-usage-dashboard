'use strict';
// Local launcher for Windows and macOS. Session files are not read by the server.
const {spawn, execFile} = require('node:child_process');
const http = require('node:http');
const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');
const url = 'http://127.0.0.1:38473/';
const page = path.join(__dirname, 'Статус_расхода_Codex.html');
const server = path.join(__dirname, 'codex-dashboard-server.cjs');
const noBrowser = process.argv.includes('--no-browser');
function hash(data) { return crypto.createHash('sha256').update(data).digest('hex'); }
function verifyServer() {
  return new Promise(resolve => {
    const request = http.get(url, {headers: {Host: '127.0.0.1:38473'}, timeout: 2000}, res => {
      let chunks = [], length = 0;
      res.on('data', chunk => { length += chunk.length; if (length > 2_000_000) request.destroy(); else chunks.push(chunk); });
      res.on('end', () => { try { resolve(res.statusCode === 200 && res.headers['x-dashboard-server'] === 'benchlm-manual-1' && hash(Buffer.concat(chunks)) === hash(fs.readFileSync(page))); } catch { resolve(false); } });
    });
    request.on('timeout', () => request.destroy()); request.on('error', () => resolve(false));
  });
}
function openBrowser() {
  if (noBrowser) return;
  if (process.platform === 'darwin') {
    execFile('/usr/bin/open', [url], err => {
      if (err) console.error(`Could not open browser automatically. Open ${url} manually.`);
    });
    return;
  }
  if (process.platform !== 'win32') { console.log(`Open ${url} in Chrome or Edge.`); return; }
  execFile('rundll32.exe', ['url.dll,FileProtocolHandler', url], err => {
    if (err) console.error(`Could not open browser automatically. Open ${url} manually.`);
  });
}
async function main() {
  if (!fs.existsSync(page) || !fs.existsSync(server)) throw new Error('Dashboard files are missing. Keep all project files together.');
  const child = spawn(process.execPath, [server], {cwd: __dirname, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true});
  let started = false, errorText = '';
  child.stderr.on('data', data => { errorText += data.toString(); });
  child.once('error', err => { console.error(`Server failed to start: ${err.message}`); process.exitCode = 1; });
  child.stdout.once('data', async data => {
    started = true; process.stdout.write(data);
    if (!await verifyServer()) { console.error('The local dashboard could not be verified.'); child.kill(); process.exitCode = 1; return; }
    console.log('Keep this terminal open; press Ctrl+C to stop. Select your .codex folder in settings.');
    openBrowser();
  });
  child.once('exit', async code => {
    if (started) { if (code && !process.exitCode) process.exitCode = code; return; }
    if (errorText.includes('EADDRINUSE') && await verifyServer()) {
      console.log(`This exact dashboard is already running: ${url}`); openBrowser(); return;
    }
    console.error(errorText.trim() || 'Server exited before startup.');
    console.error('If port 38473 is occupied, stop the old dashboard or other application and try again.');
    process.exitCode = 1;
  });
  process.on('SIGINT', () => { if (!child.killed) child.kill(); process.exit(0); });
  process.on('SIGTERM', () => { if (!child.killed) child.kill(); process.exit(0); });
}
main().catch(err => { console.error(err.message); process.exitCode = 1; });
