// Compatibility launcher: there is only one test host and one control center.
import { startTestCenter } from './s03-test-host.mjs';
const center = await startTestCenter({enabled:process.env.RWA_LOCAL_TEST_ONLY==='1'});
console.log('Unified isolated test center: '+center.launch);
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,async()=>{await center.close();process.exit(0)});
