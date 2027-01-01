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

const adapter = [redirect, closed, survey, file('/site/en'), file('/site/en/survey'), file('/site/es/survey'), denied];
const find = (routes: Route[], path: string) => routes.find((route) => new RegExp(route.source, 'u').test(path));

describe('servePagesAsFiles', () => {
    it('should send the public address to the file before the rewrite sends it to the server', () => {
        const routes = servePagesAsFiles(adapter, 'en');

        expect(find(routes, '/')?.target?.targetUri).toBe('/site/en.html');
        expect(find(routes, '/survey')?.target?.targetUri).toBe('/site/en/survey.html');
        expect(find(routes, '/en/survey')?.target?.targetUri).toBe('/site/en/survey.html');
        expect(find(routes, '/es/survey')?.target?.targetUri).toBe('/site/es/survey.html');
    });

    it('should leave the data of a page and a post opened from a tag in the server, and the address of the host', () => {
        expect(find(servePagesAsFiles(adapter, 'en'), '/survey')?.condition).toEqual({
            and: [
                expect.objectContaining({ operationType: 'Header', key: 'rsc', operation: 'Missing' }),
                expect.objectContaining({ operationType: 'Query', key: 'tag', operation: 'Missing' }),
                { operationType: 'Header', key: 'host', value: 'the-last-dance.amplify.app', operation: 'NotEq' },
            ],
        });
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

    it('should keep the internal paths closed when the long rules go', () => {
        const routes = servePagesAsFiles(adapter, 'en');

        expect(routes.every((route) => route.source.length <= MAX_SOURCE)).toBe(true);
        expect(find(routes, '/site/en')).toBe(closed);
        expect(find(routes, '/site/en/survey')).toBe(closed);
    });

    it('should keep the error pages, which have no public address', () => {
        const notFound = file('/site/en/not-found-page');
        const routes = servePagesAsFiles([...adapter, notFound], 'en');

        expect(find(routes, '/site/en/not-found-page')).toBe(notFound);
        expect(find(routes, '/not-found-page')).toBeUndefined();
    });

    it('should leave a page with an ñ in the server and write no rule with it', () => {
        const routes = servePagesAsFiles([...adapter, file('/site/gl/blog/react/compoñentes')], 'en');

        expect(JSON.stringify(routes)).not.toContain('ñ');
    });

    it.each([
        ['the rule that closes /site is gone', adapter.filter((route) => route !== closed)],
        ['no page is a file', [redirect, closed, survey]],
        ['another rule is too long', [...adapter, { source: `^/${'x'.repeat(MAX_SOURCE)}$`, target: server }]],
    ])('should stop the deploy when %s', (_, routes) => {
        expect(() => servePagesAsFiles(routes, 'en')).toThrow();
    });
});
