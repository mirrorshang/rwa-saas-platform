import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { finalProductDemo } from '../src/finalProductDemo.ts';
import { jointPublications, JOINT_TEST_APPLICATIONS, JOINT_TEST_PUBLICATIONS } from '../src/jointTestState.ts';
import snapshots from '../../investor-portal/src/generated/published-offerings.json' with { type: 'json' };

const host = '127.0.0.1';
const marketPort = Number(process.env.MARKET_DEMO_PORT || 5197);
const websitePort = Number(process.env.WEBSITE_DEMO_PORT || 5198);

// Each app uses its own locked Vite version.
async function start(app, port, options) {
  const root = path.resolve(import.meta.dirname, '../..', app);
  const vite = path.join(root, 'node_modules/vite/dist/node/index.js');
  const { createServer } = await import(pathToFileURL(vite).href);
  const server = await createServer({
    root, server: { host, port, strictPort: true }, ...options,
  });
  await server.listen();
}

// Synthetic approvals belong only to the standalone marketplace origin.
const publications = jointPublications(finalProductDemo())
  .filter(({ dto }) => dto.source.offeringId !== 'SBO-EQ-OLD');
for (const dto of snapshots.slice(0, 2)) {
  publications.push({ dto, sale: { status: 'Sandbox 认购中', capacity: dto.offering.totalUnits } });
}
const applications = publications.map(({ dto }) => ({
  offeringId: dto.issuer.slug + '--' + dto.source.offeringId,
  publicationId: dto.source.publicationId,
}));
const seed = {
  [JOINT_TEST_APPLICATIONS]: applications,
  'rwa-v11-joint-listings': applications.map(item => ({
    ...item, channel: 'M', review: '已批准', publication: '已上架',
  })),
  [JOINT_TEST_PUBLICATIONS]: publications,
};

function initializeMarket(data) {
  if (location.hostname !== '127.0.0.1' || !/^\/m(\/|$)/.test(location.pathname)) return;
  if (Object.keys(data).some(key => localStorage.getItem(key) !== null)) return;
  for (const [key, rows] of Object.entries(data)) localStorage.setItem(key, JSON.stringify(rows));
}

const { issuerPort } = await import('./start-post-investment-candidate.mjs');
await start('investor-portal', marketPort, {
  configFile: false,
  plugins: [{
    name: 'market-demo',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = req.url.split('?')[0];
        if (pathname === '/') {
          res.writeHead(302, { Location: '/m' }).end();
        } else if (/^\/v(\/|$)/.test(pathname)) {
          res.writeHead(404).end();
        } else {
          next();
        }
      });
    },
    transformIndexHtml() {
      return [
        { tag: 'meta', attrs: { name: 'rwa-demo-host', content: 'v1.1' }, injectTo: 'head-prepend' },
        { tag: 'script', children: '(' + initializeMarket + ')(' + JSON.stringify(seed).replaceAll('<', '\\u003c') + ')', injectTo: 'head-prepend' },
      ];
    },
  }],
});
await start('website', websitePort, {
  configLoader: 'runner',
  mode: 'demo',
  define: {
    'import.meta.env.VITE_DEMO_MARKET_PORT': JSON.stringify(String(marketPort)),
    'import.meta.env.VITE_DEMO_ISSUER_PORT': JSON.stringify(String(issuerPort)),
  },
});
console.log('官网  http://' + host + ':' + websitePort + '/');
