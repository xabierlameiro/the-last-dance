/**
 * Makes Amplify serve the pages of the build as files, without starting a server.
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
};

/** Amplify rejects long rules. The limit is not documented: 800 characters pass and 3,000 do not. */
export const MAX_SOURCE = 800;
/** The visitor always asks again, and a deploy empties the cache of Amplify. */
const PAGE_CACHE = 'public, max-age=0, s-maxage=604800';

/** What the server sends. Amplify serves the files without a charset, and the page declares it too far down. */
const PAGE_HEADERS = {
    'content-type': 'text/html; charset=utf-8',
    vary: 'rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch, next-url',
};

/** `/site/<lang>/<page>.html`. Its address starts at the language, which the default one can leave out. */
const PAGE_FILE = /^\/site\/([a-z]{2})(\/.+)?\.html$/u;
const isErrorPage = (path: string) => /\/(?:not-found-page|server-error)\b/u.test(path);
const isAscii = (text: string) => /^[ -~]+$/u.test(text);

const missing = (operationType: 'Header' | 'Query', key: string): Condition => ({
    operationType,
    key,
    value: '',
    operation: 'Missing',
});

/** Its answers carry a `noindex` that only the server adds. */
const HOST_ADDRESS = 'the-last-dance.amplify.app';

/** The links of the site ask the same address for the data of the page, and from a tag the post is another one. */
const PLAIN_VISIT: Condition = {
    and: [
        missing('Header', 'rsc'),
        missing('Query', 'tag'),
        { operationType: 'Header', key: 'host', value: HOST_ADDRESS, operation: 'NotEq' },
    ],
};

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\/]/gu, '\\$&');

const publicPaths = (lang: string, page: string, defaultLang: string) =>
    lang === defaultLang ? [page || '/', `/${lang}${page}`] : [`/${lang}${page}`];

const pageRoutes = (file: string, defaultLang: string): Route[] => {
    const [, lang, page = ''] = PAGE_FILE.exec(file) ?? [];
    // Amplify refuses a raw `ñ`. That page stays in the server.
    if (!lang || isErrorPage(file) || !isAscii(file)) return [];
    return publicPaths(lang, page, defaultLang).map((path) => ({
        source: `^${escapeRegExp(path)}$`,
        methods: ['GET', 'HEAD'],
        condition: PLAIN_VISIT,
        target: { kind: 'rewrite', targetUri: file, cacheControl: PAGE_CACHE },
        headers: PAGE_HEADERS,
    }));
};

/**
 * Amplify goes through the rules again with the address of the file, which the emulator does not do. Without this
 * one, the rule that closes `/site/…` takes it and the page is a 404.
 */
const FILES: Route = {
    source: '^/site/(?!.*/(?:not-found-page|server-error)\\.).+\\.html$',
    methods: ['GET', 'HEAD'],
    target: { kind: 'static', cacheControl: PAGE_CACHE },
};

/** The rule that closes `/site/…`, the first of `siteRewrites`. Nothing inside gets past it but the error pages. */
const isClosedSite = (route: Route) => route.source.startsWith('^\\/site(?:\\/((?!');
const isInsideSite = (route: Route) => /^\^(?:\(\?:\\\/site\\\/|\/\(\?:site\/)/u.test(route.source);
const isErrorRoute = (route: Route) =>
    route.source.length <= MAX_SOURCE && isErrorPage(route.source.replaceAll('\\', ''));

export const servePagesAsFiles = (routes: Route[], defaultLang: string): Route[] => {
    const closed = routes.findIndex(isClosedSite);
    if (closed < 0) throw new Error('The rule that closes /site is not in the manifest');

    const pages = routes.flatMap(({ target }) =>
        target?.kind === 'rewrite' && target.targetUri ? pageRoutes(target.targetUri, defaultLang) : [],
    );
    if (!pages.length) throw new Error('The build left no page as a file');

    const rest = routes.slice(closed).filter((route) => !isInsideSite(route) || isErrorRoute(route));
    const result = [...routes.slice(0, closed), ...pages, FILES, ...rest];

    const long = result.find((route) => route.source.length > MAX_SOURCE);
    if (long) throw new Error(`Amplify would reject this rule: ${long.source.slice(0, 80)}…`);
    return result;
};
