import path from 'node:path';
import { startTestCenter } from '../../s03-test-host.mjs';
const dist=path.resolve('D:\\360MoveData\\Users\\82623\\Documents\\ChatGPT\\RWA SAAS\\.worktrees\\s04a-issuer-fix\\apps\\issuer\\dist');
const center=await startTestCenter({enabled:true,issuerDist:dist,vmDist:dist});
console.log(JSON.stringify({launch:center.launch,scenes:center.scenes,dist}));
for(const signal of ['SIGINT','SIGTERM']) process.on(signal,async()=>{await center.close();process.exit(0);});
