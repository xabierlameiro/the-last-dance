import { locales } from '../../src/constants/site.ts';

/**
 * Makes Amplify serve what the build already made as files, without starting a server: the pages, the data
 * that the links between them ask for, and the 404.
 *
 * The adapter writes each page as a file, but the public address never gets to it: the rewrites of
 * `siteRewrites` go before, and the adapter sends them all to the server.
 */

type Condition =
    { operationType: 'Header' | 'Query'; key: string; value: string; operation: string } | { and: Condition[] };
type Target = { kind: string; targetUri?: string; cacheControl?: string; computeName?: string };
export type Route = {
    source: string;
    methods?: string[];
    target?: Target;
    condition?: Condition;
    headers?: Record<string, string>;
    fallback?: Target;
    statusCode?: number;
};

/** Amplify rejects long rules. The limit is not documented: 800 characters pass and 3,000 do not. */
export const MAX_SOURCE = 800;
/** The visitor always asks again, and a deploy empties the cache of Amplify. */
const PAGE_CACHE = 'public, max-age=0, s-maxage=604800';
/** Any address can be a 404, so they leave the cache sooner. */
const NOT_FOUND_CACHE = 'public, max-age=0, s-maxage=3600';

const HTML = 'text/html; charset=utf-8';
const VARY = 'rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch';

/** `/site/<lang>/<page>.html`. Its address starts at the language, which the default one can leave out. */
const PAGE_FILE = /^\/site\/([a-z]{2})(\/.+)?\.html$/u;
const isErrorPage = (path: string) => /\/(?:not-found-page|server-error)\b/u.test(path);
const isAscii = (text: string) => /^[ -~]+$/u.test(text);

const when = (operationType: 'Header' | 'Query', key: string, operation: string, value = ''): Condition => ({
    operationType,
    key,
    value,
    operation,
});

/** Its answers carry a `noindex` that only the server adds. */
const HOST_ADDRESS = 'the-last-dance.amplify.app';
const NOT_THE_HOST = when('Header', 'host', 'NotEq', HOST_ADDRESS);
/** From a tag the post is another one. */
const NO_TAG = when('Query', 'tag', 'Missing');
const FROM_A_LINK = when('Header', 'rsc', 'Eq', '1');
const SEGMENT = 'next-router-segment-prefetch';

/** What the site can ask of the address of a page: the page and, from a link, its route tree and its data. */
const PAGE = {
    extension: '.html',
    // Amplify serves the files without a charset, and the page declares it too far down.
    headers: { 'content-type': HTML, vary: `${VARY}, next-url` },
    condition: { and: [when('Header', 'rsc', 'Missing'), NO_TAG, NOT_THE_HOST] },
};
const LINK_DATA: { extension: string; headers: Record<string, string>; condition: Condition }[] = [
    {
        extension: '.segments/_tree.segment.rsc.html',
        headers: { 'x-nextjs-postponed': '2' },
        condition: { and: [FROM_A_LINK, when('Header', SEGMENT, 'Eq', '/_tree'), NO_TAG, NOT_THE_HOST] },
    },
    {
        extension: '.rsc.html',
        headers: { 'x-nextjs-stale-time': '300' },
        condition: { and: [FROM_A_LINK, when('Header', SEGMENT, 'Missing'), NO_TAG, NOT_THE_HOST] },
    },
];

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\/]/gu, '\\$&');

const publicPaths = (lang: string, page: string, defaultLang: string) =>
    lang === defaultLang ? [page || '/', `/${lang}${page}`] : [`/${lang}${page}`];

const fileRoute = (path: string, targetUri: string, rule: Pick<Route, 'condition' | 'headers'>): Route => ({
    ...rule,
    source: `^${escapeRegExp(path)}$`,
    methods: ['GET', 'HEAD'],
    target: { kind: 'rewrite', targetUri, cacheControl: PAGE_CACHE },
});

const pageRoutes = (file: string, defaultLang: string, opensAsSheet: (page: string) => boolean): Route[] => {
    const [, lang, page = ''] = PAGE_FILE.exec(file) ?? [];
    // Amplify refuses a raw `ñ`. That page stays in the server.
    if (!lang || isErrorPage(file) || !isAscii(file)) return [];

    const internal = `/site/${lang}${page}`;
    const paths = publicPaths(lang, page, defaultLang);
    const { condition, headers } = PAGE;
    const pages = paths.map((path) => fileRoute(path, file, { condition, headers }));
    // The answer depends on the page that has the link.
    if (opensAsSheet(internal)) return pages;

    // Only for the address that the links of the site use.
    const data = LINK_DATA.map((kind) =>
        fileRoute(paths[0] as string, internal + kind.extension, {
            condition: kind.condition,
            headers: {
                'content-type': 'text/x-component',
                vary: VARY,
                'x-nextjs-prerender': '1',
                'x-nextjs-rewritten-path': internal,
                ...kind.headers,
            },
        }),
    );
    return [...pages, ...data];
};

/**
 * Next adds `_rsc` to the address when it asks for data. Without it the data would take the place of the page
 * in the cache, and anybody can send the header. The server redirects those requests.
 */
const DATA_WITHOUT_MARK: Route = {
    // Not the files: see `FILES`.
    source: '^/(?!site/).*$',
    condition: { and: [FROM_A_LINK, when('Query', '_rsc', 'Missing')] },
    target: { kind: 'compute', computeName: 'default' },
};

/** The last rewrites of `siteRewrites`, which take what nothing else answers: `/es/…` and the rest. */
const unknownIn = (lang: string) => `^\\/${lang}(?:\\/((?:[^\\/]+?)(?:\\/(?:[^\\/]+?))*))?(?:\\/)?$`;
const UNKNOWN = '^(?:\\/((?!_next\\/).*))(?:\\/)?$';
/** The server also knows addresses in capitals or encoded, and those are for it to judge. */
const PLAIN_ADDRESS = '[^A-Z%]*$';

const notFoundRoute = (route: Route, defaultLang: string): Route[] => {
    const inLanguage = locales.find((lang) => route.source === unknownIn(lang));
    if (!inLanguage && route.source !== UNKNOWN) return [route];
    const file = {
        source: inLanguage ? `^/${inLanguage}/${PLAIN_ADDRESS}` : `^/(?!_next/)${PLAIN_ADDRESS}`,
        methods: ['GET', 'HEAD'],
        target: {
            kind: 'rewrite',
            targetUri: `/site/${inLanguage ?? defaultLang}/not-found-page.html`,
            cacheControl: NOT_FOUND_CACHE,
        },
        headers: { 'content-type': HTML },
        statusCode: 404,
    };
    return [file, route];
};

/**
 * Amplify goes through the rules again with the address of the file, which the emulator does not do. Without this
 * one, the rule that closes `/site/…` takes it and the page is a 404.
 */
const FILES: Route[] = [
    {
        source: '^/site/[a-z]{2}/not-found-page\\.html$',
        methods: ['GET', 'HEAD'],
        target: { kind: 'static', cacheControl: NOT_FOUND_CACHE },
        statusCode: 404,
    },
    {
        source: '^/site/(?!.*/server-error\\.).+\\.html$',
        methods: ['GET', 'HEAD'],
        target: { kind: 'static', cacheControl: PAGE_CACHE },
    },
];

/** The rule that closes `/site/…`, the first of `siteRewrites`. Nothing inside gets past it but the error pages. */
const isClosedSite = (route: Route) => route.source.startsWith('^\\/site(?:\\/((?!');
const isInsideSite = (route: Route) => /^\^(?:\(\?:\\\/site\\\/|\/\(\?:site\/)/u.test(route.source);
const isErrorRoute = (route: Route) =>
    route.source.length <= MAX_SOURCE && isErrorPage(route.source.replaceAll('\\', ''));

/** A page that opens over another one when the link is in the site. */
const isSheet = ({ condition }: Route) => condition !== undefined && 'key' in condition && condition.key === 'next-url';

export const servePagesAsFiles = (routes: Route[], defaultLang: string): Route[] => {
    const closed = routes.findIndex(isClosedSite);
    if (closed < 0) throw new Error('The rule that closes /site is not in the manifest');

    const sheets = routes.filter(isSheet).map((route) => new RegExp(route.source, 'u'));
    if (!sheets.length) throw new Error('The rules of the pages that open as a sheet are not in the manifest');
    const opensAsSheet = (page: string) => sheets.some((source) => source.test(page));
    const pages = routes.flatMap(({ target }) =>
        target?.kind === 'rewrite' && target.targetUri ? pageRoutes(target.targetUri, defaultLang, opensAsSheet) : [],
    );
    if (!pages.length) throw new Error('The build left no page as a file');

    const rest = routes
        .slice(closed)
        .filter((route) => !isInsideSite(route) || isErrorRoute(route))
        .flatMap((route) => notFoundRoute(route, defaultLang));
    if (rest.filter((route) => route.statusCode === 404).length !== locales.length + 1) {
        throw new Error('The rules of the 404 are not the expected ones');
    }
    const result = [...routes.slice(0, closed), DATA_WITHOUT_MARK, ...pages, ...FILES, ...rest];

    const long = result.find((route) => route.source.length > MAX_SOURCE);
    if (long) throw new Error(`Amplify would reject this rule: ${long.source.slice(0, 80)}…`);
    return result;
};
