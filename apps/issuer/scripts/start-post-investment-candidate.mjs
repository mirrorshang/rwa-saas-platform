import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Serve the existing V application under the same origin so only its controlled public Mock
// registry is shared. No account/ledger transfer or new API is introduced.
const investorRoot=path.resolve(root,'../investor-portal');
const {createServer:createInvestorServer}=await import(pathToFileURL(path.join(investorRoot,'node_modules/vite/dist/node/index.js')).href);
const investorServer=await createInvestorServer({
 root:investorRoot,configFile:false,base:'/investor-app/',
 cacheDir:path.join(root,'.candidate-cache/investor-vite'),
 server:{host:'127.0.0.1',port:Number(process.env.INVESTOR_CANDIDATE_PORT||5196),strictPort:true,hmr:{port:Number(process.env.INVESTOR_CANDIDATE_PORT||5196)}},
 plugins:[{name:'issuer-site-host',transformIndexHtml(){
   const sha=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8',windowsHide:true}).trim();
   return [{tag:'link',attrs:{rel:'icon',href:'data:,'},injectTo:'head'},{tag:'meta',attrs:{name:'rwa-demo-host',content:'v1.1'},injectTo:'head'},{tag:'meta',attrs:{name:'issuer-site-host',content:'v1.1'},injectTo:'head'},{tag:'meta',attrs:{name:'investor-site-app',content:'apps/investor-portal'},injectTo:'head'},{tag:'meta',attrs:{name:'issuer-candidate-sha',content:sha},injectTo:'head'}];
 }}],
});
await investorServer.listen();
const server = await createServer({
  root, configFile:path.join(root,'vite.config.ts'), configLoader:'runner',
  cacheDir:path.join(root,'.candidate-cache'),
  server:{host:'127.0.0.1',port:Number(process.env.ISSUER_CANDIDATE_PORT||5195),strictPort:true,proxy:{
    '/investor-app':{target:'http://127.0.0.1:'+Number(process.env.INVESTOR_CANDIDATE_PORT||5196),changeOrigin:true,ws:true},
    '/v/':{target:'http://127.0.0.1:'+Number(process.env.INVESTOR_CANDIDATE_PORT||5196),changeOrigin:true,rewrite:url=>'/investor-app'+url},
  }},
  plugins:[{name:'issuer-post-investment-candidate',transformIndexHtml(){
    const sha=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8',windowsHide:true}).trim();
    return [
      {tag:'link',attrs:{rel:'icon',href:'data:,'},injectTo:'head'},
      {tag:'meta',attrs:{name:'rwa-demo-host',content:'v1.1'},injectTo:'head'},
      {tag:'meta',attrs:{name:'issuer-candidate-sha',content:sha},injectTo:'head'},
      {tag:'meta',attrs:{name:'issuer-candidate-branch',content:'codex/v11-issuer-post-investment-remediation'},injectTo:'head'},
      {tag:'meta',attrs:{name:'issuer-post-investment-specialist',content:'v1'},injectTo:'head'},
      {tag:'meta',attrs:{name:'issuer-final-product-candidate',content:'v1'},injectTo:'head'},
    ];
  }}],
});
await server.listen();
server.printUrls();
