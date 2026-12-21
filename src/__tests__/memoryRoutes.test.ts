import fs from 'fs';
import path from 'path';

const PAGES = path.join(process.cwd(), 'src/pages');
const WORKFLOW = path.join(process.cwd(), '.github/workflows/next-leak.yml');

/** Pages the memory job does not measure, each with its reason. */
const LEFT_OUT: Record<string, string> = {
    '/404': 'answers with an error status, which next-leak does not measure',
    '/500': 'answers with an error status, which next-leak does not measure',
    '/blog': 'only redirects',
    '/blog/[category]': 'only redirects',
};

/** Every page as a route. The API routes stay out: each request would reach a third-party service. */
const pageRoutes = (dir = PAGES): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) return entry.name === 'api' ? [] : pageRoutes(full);
        if (!entry.name.endsWith('.tsx') || entry.name.startsWith('_')) return [];
        const route = path
            .relative(PAGES, full)
            .replace(/\.tsx$/, '')
            .replace(/(^|\/)index$/, '');
        return [`/${route}`];
    });

const measured = /--routes (\S+)/.exec(fs.readFileSync(WORKFLOW, 'utf8'))?.[1]?.split(',') ?? [];

// next-leak reads each entry as a template or a prefix; `/` is the home page alone.
const isMeasured = (route: string) =>
    measured.some((entry) => route === entry || (entry !== '/' && route.startsWith(`${entry}/`)));

describe('routes of the memory job', () => {
    it('measures every page, or says why not', () => {
        const unlisted = pageRoutes().filter((route) => !isMeasured(route) && !(route in LEFT_OUT));
        expect(unlisted).toEqual([]);
    });

    it('names no page that does not exist, and none twice', () => {
        const routes = pageRoutes();
        const gone = measured.filter(
            (entry) => !routes.some((route) => route === entry || route.startsWith(`${entry}/`)),
        );
        expect(gone).toEqual([]);
        expect(Object.keys(LEFT_OUT).filter((route) => !routes.includes(route) || isMeasured(route))).toEqual([]);
    });
});
