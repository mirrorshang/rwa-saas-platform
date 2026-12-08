import {startTestCenter} from "file:///D:/360MoveData/Users/82623/Documents/ChatGPT/RWA%20SAAS/.worktrees/s06b-final-product-audit/docs/V1.1/S06-A/s06a-test-host.mjs";
import path from "node:path";
const root="D:/360MoveData/Users/82623/Documents/ChatGPT/RWA SAAS/.worktrees";
const host=await startTestCenter({enabled:true,issuerDist:path.join(root,"s06b-final-product-audit/apps/issuer/dist"),vmDist:path.join(root,"s06b-final-audit-vm/apps/investor-portal/dist"),residentialPort:8765,debtPort:8766});
console.log(JSON.stringify({scenes:host.scenes,token:host.token}));
for(const sig of ["SIGINT","SIGTERM"])process.on(sig,async()=>{await host.close();process.exit(0)});
