import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const server = await createServer({
  root, configFile:path.join(root,'vite.config.ts'), configLoader:'runner',
  cacheDir:path.join(root,'.candidate-cache'),
  server:{host:'127.0.0.1',port:Number(process.env.ISSUER_CANDIDATE_PORT||5195),strictPort:true},
  plugins:[{name:'issuer-post-investment-candidate',transformIndexHtml(){
    const sha=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8',windowsHide:true}).trim();
    return [
      {tag:'meta',attrs:{name:'rwa-demo-host',content:'v1.1'},injectTo:'head'},
      {tag:'meta',attrs:{name:'issuer-candidate-sha',content:sha},injectTo:'head'},
      {tag:'meta',attrs:{name:'issuer-candidate-branch',content:'codex/v11-issuer-post-investment-remediation'},injectTo:'head'},
    ];
  }}],
});
await server.listen();
server.printUrls();
