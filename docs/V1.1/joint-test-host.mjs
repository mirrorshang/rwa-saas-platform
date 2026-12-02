import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createJointScenario } from './joint-test-scenarios.mjs';
import { samplePdf } from './joint-test-pdf.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const issuerDist = path.resolve(here, '../../apps/issuer/dist');
const vmDist = path.resolve(process.argv[2] || '');
const consoleFile = path.resolve(here, 'joint-test-console.html');
const port = Number(process.argv[3] || 8765);
if (!fs.existsSync(path.join(issuerDist, 'index.html')) || !fs.existsSync(path.join(vmDist, 'index.html')))
  throw new Error('先以 --base /issuer/ 和 --base /investor/ 构建两端，再传入 V/M dist 绝对路径');
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('端口无效');

const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json; charset=utf-8', '.ico': 'image/x-icon' };
function sendFile(res, root, relative) {
  const target = path.resolve(root, relative);
  if (target !== root && !target.startsWith(root + path.sep)) { res.writeHead(403); res.end(); return; }
  fs.readFile(target, (error, content) => {
    if (error) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': mime[path.extname(target)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' });
    res.end(content);
  });
}
http.createServer((req, res) => {
  if (req.method !== 'GET') { res.writeHead(405); res.end(); return; }
  const pathname = new URL(req.url || '/', 'http://127.0.0.1').pathname;
  if (pathname === '/test-console') return sendFile(res, here, path.basename(consoleFile));
  if (pathname === '/test-scenarios/residential' || pathname === '/test-scenarios/debt') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(createJointScenario(pathname.split('/').at(-1))));
    return;
  }
  const sample = /^\/test-documents\/(residential|debt)\/([^/]+\.pdf)$/.exec(pathname);
  if (sample) {
    const scenario = createJointScenario(sample[1]);
    const name = decodeURIComponent(sample[2]);
    const document = scenario.manifest.documents.find(item => item.name === name);
    if (!document) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="rwa-sample-${scenario.kind}-${scenario.manifest.documents.indexOf(document) + 1}.pdf"; filename*=UTF-8''${encodeURIComponent(name)}`, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' });
    res.end(samplePdf(scenario.manifest, document));
    return;
  }
  if (pathname.startsWith('/issuer/assets/')) return sendFile(res, issuerDist, pathname.slice('/issuer/'.length));
  if (pathname === '/issuer/favicon.png') return sendFile(res, issuerDist, 'favicon.png');
  if (pathname.startsWith('/investor/assets/')) return sendFile(res, vmDist, pathname.slice('/investor/'.length));
  if (pathname === '/favicon.ico' || pathname === '/robots.txt') return sendFile(res, issuerDist, pathname.slice(1));
  if (pathname === '/' || pathname === '/issuer' || pathname === '/issuer/'
      || /^\/(dashboard|assets|instruments|offerings|issuance-readiness|portal|investors|funds|token|revenue|reports|company)(?:\/|$)/.test(pathname))
    return sendFile(res, issuerDist, 'index.html');
  if (pathname === '/m' || pathname.startsWith('/m/') || /^\/v\/[a-z0-9-]+(?:\/|$)/.test(pathname)) return sendFile(res, vmDist, 'index.html');
  res.writeHead(404); res.end();
}).listen(port, '127.0.0.1', () => console.log(`Joint test host: http://127.0.0.1:${port}/test-console`));
