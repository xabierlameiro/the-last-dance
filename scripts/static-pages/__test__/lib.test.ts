import { MAX_SOURCE, servePagesAsFiles, type Route } from '../lib';

const server = { kind: 'compute', computeName: 'default' };
const file = (page: string): Route => ({
    source: `^(?:${page.replaceAll('/', '\\/')})(?:\\/$)?$`,
    methods: ['GET', 'HEAD'],
    target: { kind: 'rewrite', targetUri: `${page}.html` },
    fallback: server,
});
const redirect: Route = { source: '^\\/about$', target: { kind: 'redirect', targetUri: '/' } };
const closed: Route = {
    source: '^\\/site(?:\\/((?!(?:en|es|gl)\\/(?:not-found-page|server-error)$).*))(?:\\/)?$',
    target: server,
};
const survey: Route = { source: '^(?:\\/(blog|survey))(?:\\/)?$', target: server };
const denied: Route = { source: `^/(?:${'site/en\\.html|'.repeat(300)}x)/?$`, target: server };

const sheet: Route = {
    source: '^\\/site(?:\\/([^\\/]+?))\\/survey(?:\\/)?$',
    target: server,
    condition: { operationType: 'Header', key: 'next-url', value: '/site/.*', operation: 'Eq' },
};
const [unknownInEnglish, unknownInSpanish, unknownInGalician] = ['en', 'es', 'gl'].map((lang) => ({
    source: `^\\/${lang}(?:\\/((?:[^\\/]+?)(?:\\/(?:[^\\/]+?))*))?(?:\\/)?$`,
    target: server,
})) as [Route, Route, Route];
const unknown: Route = { source: '^(?:\\/((?!_next\\/).*))(?:\\/)?$', target: server };

const files = ['/site/en', '/site/en/survey', '/site/es/survey', '/site/es/settings'].map(file);
const adapter = [
    redirect,
    closed,
    survey,
    sheet,
    ...files,
    denied,
    unknownInEnglish,
    unknownInSpanish,
    unknownInGalician,
    unknown,
];

type Query = Record<string, string>;
const meets = (condition: Route['condition'], headers: Query, query: Query): boolean => {
    if (!condition) return true;
    if ('and' in condition) return condition.and.every((each) => meets(each, headers, query));
    const value = (condition.operationType === 'Header' ? headers : query)[condition.key];
    if (condition.operation === 'Missing') return value === undefined;
    return condition.operation === 'Eq' ? value === condition.value : value !== condition.value;
};
/** The first rule that takes the request, as Amplify does. */
const find = (routes: Route[], path: string, headers: Query = {}, query: Query = {}) =>
    routes.find((route) => new RegExp(route.source, 'u').test(path) && meets(route.condition, headers, query));
const LINK = { rsc: '1' };
const TREE = { rsc: '1', 'next-router-segment-prefetch': '/_tree' };

describe('servePagesAsFiles', () => {
    it('should send the public address to the file before the rewrite sends it to the server', () => {
        const routes = servePagesAsFiles(adapter, 'en');

        expect(find(routes, '/')?.target?.targetUri).toBe('/site/en.html');
        expect(find(routes, '/survey')?.target?.targetUri).toBe('/site/en/survey.html');
        expect(find(routes, '/en/survey')?.target?.targetUri).toBe('/site/en/survey.html');
        expect(find(routes, '/es/survey')?.target?.targetUri).toBe('/site/es/survey.html');
    });

    it('should answer a link with the data of the page, and its prefetch with the tree', () => {
        const routes = servePagesAsFiles(adapter, 'en');
        const data = find(routes, '/es/settings', LINK, { _rsc: 'x' });
        const tree = find(routes, '/es/settings', TREE, { _rsc: 'x' });

        expect(data?.target?.targetUri).toBe('/site/es/settings.rsc.html');
        expect(data?.headers).toMatchObject({
            'content-type': 'text/x-component',
            'x-nextjs-rewritten-path': '/site/es/settings',
        });
        expect(tree?.target?.targetUri).toBe('/site/es/settings.segments/_tree.segment.rsc.html');
        expect(tree?.headers).toMatchObject({ 'x-nextjs-postponed': '2' });
    });

    it.each([
        ['data asked without the mark that keeps it apart in the cache', '/es/settings', LINK, {}],
        ['the data of a page that opens as a sheet', '/es/survey', LINK, { _rsc: 'x' }],
        ['another part of the page', '/es/settings', { ...LINK, 'next-router-segment-prefetch': '/a' }, { _rsc: 'x' }],
        ['a post opened from a tag', '/es/settings', {}, { tag: 'react' }],
        ['the address of the host', '/es/settings', { host: 'the-last-dance.amplify.app' }, {}],
    ] as [string, string, Query, Query][])('should leave %s in the server', (_, path, headers, query) => {
        // Without the 404, which would hide that no page took the request.
        const routes = servePagesAsFiles(adapter, 'en').filter((route) => route.statusCode !== 404);

        expect(find(routes, path, headers, query)?.target).toEqual(server);
    });

    it('should answer an unknown address with the 404 of its language', () => {
        const routes = servePagesAsFiles(adapter, 'en');

        expect(find(routes, '/es/nope')).toMatchObject({
            statusCode: 404,
            target: { targetUri: '/site/es/not-found-page.html' },
        });
        expect(find(routes, '/wp-login.php')).toMatchObject({
            statusCode: 404,
            target: { targetUri: '/site/en/not-found-page.html' },
        });
    });

    it('should leave to the server an address in capitals or encoded, which it may know', () => {
        const routes = servePagesAsFiles(adapter, 'en');

        expect(find(routes, '/ES')).toBe(unknown);
        expect(find(routes, '/es/compo%C3%B1entes')).toBe(unknownInSpanish);
    });

    it('should say the page is UTF-8, which Amplify does not', () => {
        expect(find(servePagesAsFiles(adapter, 'en'), '/survey')?.headers?.['content-type']).toBe(
            'text/html; charset=utf-8',
        );
    });

    it('should not put a page before a redirect', () => {
        expect(servePagesAsFiles(adapter, 'en')[0]).toBe(redirect);
    });

    it('should serve the file when Amplify goes through the rules again with its address', () => {
        const routes = servePagesAsFiles(adapter, 'en');

        for (const path of ['/', '/survey', '/es/survey']) {
            const target = find(routes, path)?.target?.targetUri as string;
            expect(find(routes, target)?.target?.kind).toBe('static');
        }
    });

    it('should keep the 404 and the data of a link on that second time', () => {
        const routes = servePagesAsFiles(adapter, 'en');

        expect(find(routes, '/site/es/not-found-page.html')).toMatchObject({
            target: { kind: 'static' },
            statusCode: 404,
        });
        expect(find(routes, '/site/en/survey.rsc.html')?.target?.kind).toBe('static');
        expect(find(routes, '/site/en/survey.segments/_tree.segment.rsc.html')?.target?.kind).toBe('static');
    });

    it('should keep the internal paths closed when the long rules go', () => {
        const routes = servePagesAsFiles(adapter, 'en');

        expect(routes.every((route) => route.source.length <= MAX_SOURCE)).toBe(true);
        expect(find(routes, '/site/en')).toBe(closed);
        expect(find(routes, '/site/en/survey')).toBe(closed);
    });

    it('should keep the error pages, which have no public address', () => {
        const notFound = file('/site/en/not-found-page');
        const routes = servePagesAsFiles([notFound, ...adapter], 'en');

        expect(find(routes, '/site/en/not-found-page')).toBe(notFound);
        expect(find(routes, '/not-found-page')?.statusCode).toBe(404);
    });

    it('should leave a page with an ñ in the server and write no rule with it', () => {
        const routes = servePagesAsFiles([...adapter, file('/site/gl/blog/react/compoñentes')], 'en');

        expect(JSON.stringify(routes)).not.toContain('ñ');
    });

    it.each([
        ['the rule that closes /site is gone', adapter.filter((route) => route !== closed)],
        ['no page is a file', adapter.filter((route) => route.target?.kind !== 'rewrite')],
        ['a rule of the 404 is gone', adapter.slice(0, -1)],
        ['no page opens as a sheet', adapter.filter((route) => route !== sheet)],
        ['another rule is too long', [...adapter, { source: `^/${'x'.repeat(MAX_SOURCE)}$`, target: server }]],
    ])('should stop the deploy when %s', (_, routes) => {
        expect(() => servePagesAsFiles(routes, 'en')).toThrow();
    });
});
