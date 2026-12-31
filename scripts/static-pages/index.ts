// Runs in deploy.yml between the build and the upload. A throw stops the deploy.
import fs from 'fs';
import { defaultLocale } from '../../src/constants/site.ts';
import { servePagesAsFiles, type Route } from './lib.ts';

const MANIFEST = '.amplify/deployment-manifest.json';

const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) as { routes: Route[] };
const routes = servePagesAsFiles(manifest.routes, defaultLocale);
fs.writeFileSync(MANIFEST, JSON.stringify({ ...manifest, routes }, null, 2));

const files = routes.filter((route) => route.target?.kind === 'rewrite' && route.condition);
console.log(`[static-pages] ${files.length} addresses served as files, ${routes.length} rules`);
