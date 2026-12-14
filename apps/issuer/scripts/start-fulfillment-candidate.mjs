import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const server=await createServer({root,configFile:path.join(root,'vite.config.ts'),configLoader:'runner',cacheDir:path.join(root,'.candidate-cache/fulfillment-vite'),server:{host:'127.0.0.1',port:Number(process.env.PI_PORT||5197),strictPort:true},plugins:[{name:'post-investment-specialist',transformIndexHtml(){return [{tag:'meta',attrs:{name:'rwa-demo-host',content:'v1.1'},injectTo:'head'},{tag:'meta',attrs:{name:'issuer-post-investment-specialist',content:'v1'},injectTo:'head'},{tag:'meta',attrs:{name:'issuer-candidate-sha',content:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8',windowsHide:true}).trim()},injectTo:'head'},{tag:'link',attrs:{rel:'icon',href:'data:,'},injectTo:'head'}];}}]});await server.listen();server.printUrls();
