import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// Opt-in local prototype host. No API, chain access or automatic storage migration.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const server = await createServer({
  root,
  configFile: path.join(root, 'vite.config.ts'),
  server: { host: '127.0.0.1', port: Number(process.env.ISSUER_ACCEPTANCE_PORT || 5193), strictPort: true },
  plugins: [{ name: 'issuer-local-sandbox', transformIndexHtml() {
    return [{ tag: 'meta', attrs: { name: 'rwa-demo-host', content: 'v1.1' }, injectTo: 'head' }];
  } }],
});
await server.listen();
server.printUrls();
