import path from "node:path";
import { startTestCenter } from "../../../S06-A/s06a-test-host.mjs";
const root = "D:/360MoveData/Users/82623/Documents/ChatGPT/RWA SAAS/.worktrees/s06c-unified-distribution-safety";
const audit = path.join(root, "docs/V1.1/S06-C/evidence/S06-C");
const host = await startTestCenter({
  enabled: true,
  issuerDist: path.join(audit, "build/issuer"),
  vmDist: path.join(audit, "build/vm"),
  residentialPort: 8765,
  debtPort: 8766,
});
console.log(JSON.stringify({ token: host.token, scenes: host.scenes }));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, async () => { await host.close(); process.exit(0); });
