// Isolated audit host only. Business source and the original 5193 host are unchanged.
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const candidate = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8', windowsHide: true }).trim();
const server = await createServer({
  root,
  configFile: path.join(root, 'vite.config.ts'),
  cacheDir: 'D:/RWA-SAAS-Issuer-V11-Validation-Dependencies/post-investment-audit-cache',
  server: { host: '127.0.0.1', port: Number(process.env.ISSUER_AUDIT_PORT || 5194), strictPort: true },
  plugins: [{ name: 'issuer-isolated-audit-host', transformIndexHtml() {
    return [
      { tag: 'meta', attrs: { name: 'rwa-demo-host', content: 'v1.1' }, injectTo: 'head' },
      { tag: 'meta', attrs: { name: 'issuer-candidate-sha', content: candidate }, injectTo: 'head' },
      { tag: 'meta', attrs: { name: 'issuer-audit-branch', content: 'codex/v11-issuer-post-investment-audit' }, injectTo: 'head' },
    ];
  } }],
});
await server.listen();
server.printUrls();
