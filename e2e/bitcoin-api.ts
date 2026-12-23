// The BTC Intel API for the tests: it answers the snapshot of the fixture, whose figures are invented,
// to whoever brings the token. Also serves a local site without an account:
//   node e2e/bitcoin-api.ts
//   BTC_INTEL_API_URL=http://127.0.0.1:8799 BTC_INTEL_API_TOKEN=e2e npm run dev
import fs from 'node:fs';
import http from 'node:http';

const snapshot = fs.readFileSync(new URL('./visual/fixtures/bitcoin.json', import.meta.url));

http.createServer((request, response) => {
    if (request.url === '/health') return response.writeHead(204).end();
    if (request.url !== '/v1/snapshot') return response.writeHead(404).end();
    if (request.headers.authorization !== 'Bearer e2e') return response.writeHead(401).end();
    return response.writeHead(200, { 'Content-Type': 'application/json' }).end(snapshot);
}).listen(8799, '127.0.0.1');
