import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

// Opt-in local prototype host. No API, chain access or automatic storage migration.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const candidate = execFileSync('git', ['rev-parse','HEAD'], {cwd:root, encoding:'utf8',windowsHide:true}).trim();
const server = await createServer({
  root,
  configFile: path.join(root, 'vite.config.ts'),
  server: { host: '127.0.0.1', port: Number(process.env.ISSUER_ACCEPTANCE_PORT || 5193), strictPort: true },
  plugins: [{ name: 'issuer-local-sandbox', transformIndexHtml() {
    return [{ tag: 'meta', attrs: { name: 'rwa-demo-host', content: 'v1.1' }, injectTo: 'head' }, { tag:'meta',attrs:{name:'issuer-candidate-sha',content:candidate},injectTo:'head'}];
  } }],
});
await server.listen();
server.printUrls();
