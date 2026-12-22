import { NextResponse, type NextFetchEvent, type NextRequest } from 'next/server';
import {
    buildCrawlerHitPayload,
    findAiCrawler,
    readCrawlerAnalyticsConfig,
    sendCrawlerHit,
} from '@/helpers/aiCrawler';
import { tagRenderPath } from '@/helpers/postPath';

// Once per module instance, not once per request: a missing secret on a preview would otherwise
// print a line for every crawler hit. It said "isolate" while this was edge middleware; on the Node
// runtime the lifetime is the serverless instance, which is longer, so the flag silences more.
let hasWarnedMissingConfig = false;

/**
 * @description The path as the crawler requested it. With Pages Router i18n, `nextUrl.pathname`
 * has the locale stripped, so it is put back for every non-default locale.
 */
const requestedPath = ({ nextUrl }: NextRequest): string => {
    const hasLocalePrefix = Boolean(nextUrl.locale) && nextUrl.locale !== nextUrl.defaultLocale;
    if (!hasLocalePrefix) return nextUrl.pathname;
    // `/es`, not `/es/`: the locale root is served without a trailing slash.
    const pathAfterLocale = nextUrl.pathname === '/' ? '' : nextUrl.pathname;
    return `/${nextUrl.locale}${pathAfterLocale}`;
};

/**
 * @description tag-facets-as-query-param: a post browsed from a tag is served from the tag render
 * (see `tagRenderPath`). `clone()` keeps the locale, the query and, on a data request, the build id,
 * so the client receives the tag listing whether it loads the page or navigates to it.
 */
const tagFacetResponse = (request: NextRequest): NextResponse => {
    const destination = tagRenderPath(request.nextUrl.pathname, request.nextUrl.searchParams.get('tag'));
    if (!destination) return NextResponse.next();
    const url = request.nextUrl.clone();
    url.pathname = destination;
    return NextResponse.rewrite(url);
};

/**
 * measure-real-traffic: records every request from a documented AI crawler as an `ai_crawler_hit`
 * event in a GA4 property of its own. Crawlers run no JavaScript, so gtag never sees them, and
 * Vercel Hobby keeps runtime logs for one hour — without this there is no record of them at all.
 *
 * Every other request leaves after one header read and a short substring scan.
 */
const recordCrawlerHit = (request: NextRequest, event: NextFetchEvent): void => {
    const crawler = findAiCrawler(request.headers.get('user-agent'));
    if (!crawler) return;

    // Named one by one. On `middleware.ts` this was forced — the edge runtime exposed env vars only
    // as individual `process.env.X` reads, never as an enumerable object. `proxy.ts` runs on the
    // Node runtime (`functions-config-manifest.json` declares `"runtime": "nodejs"` for
    // `/_middleware`), so `process.env` is now an ordinary object and passing it whole would work.
    // The enumeration stays anyway: `readCrawlerAnalyticsConfig` takes an explicit
    // `Record<string, string | undefined>` and validates it with Zod, and handing it exactly the two
    // keys it declares is what lets the test drive it without reaching into the global environment.
    const config = readCrawlerAnalyticsConfig({
        GA_CRAWLER_MEASUREMENT_ID: process.env.GA_CRAWLER_MEASUREMENT_ID,
        GA_CRAWLER_API_SECRET: process.env.GA_CRAWLER_API_SECRET,
    });

    if (!config) {
        if (!hasWarnedMissingConfig) {
            console.warn('[ai-crawler] GA_CRAWLER_MEASUREMENT_ID / GA_CRAWLER_API_SECRET not set: hits are not recorded');
            hasWarnedMissingConfig = true;
        }
        return;
    }

    event.waitUntil(sendCrawlerHit(buildCrawlerHitPayload(crawler, requestedPath(request)), config));
};

export function proxy(request: NextRequest, event: NextFetchEvent): NextResponse {
    recordCrawlerHit(request, event);
    return tagFacetResponse(request);
}

export const config = {
    // Only what the proxy acts on, because on Amplify it runs in one region before the cache:
    //  - AI crawlers, on pages and on the files they read most (robots.txt, sitemap.xml, llms.txt,
    //    llms-full.txt, the RSS feeds). API routes, Next internals and static assets are left out.
    //    `/` is the three homes: Next wants a segment after the language for the pattern, and they
    //    have none.
    //  - The data request of a post browsed from a tag. next.config.ts rewrites the page itself.
    // Next reads this object without running it, so the names have to be written here. A test
    // compares them with `AI_CRAWLERS`.
    matcher: [
        {
            source: '/',
            has: [
                {
                    type: 'header',
                    key: 'user-agent',
                    value: '.*(GPTBot|OAI-SearchBot|ChatGPT-User|OAI-AdsBot|ClaudeBot|Claude-SearchBot|Claude-User|PerplexityBot|Perplexity-User|[Mm]eta-[Ee]xternal[Aa]gent|[Mm]eta-[Ee]xternal[Ff]etcher|CCBot).*',
                },
            ],
        },
        {
            source: '/((?!api/|_next/|.*\\.(?:png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf|css|js|map|webmanifest)$).*)',
            has: [
                {
                    type: 'header',
                    key: 'user-agent',
                    value: '.*(GPTBot|OAI-SearchBot|ChatGPT-User|OAI-AdsBot|ClaudeBot|Claude-SearchBot|Claude-User|PerplexityBot|Perplexity-User|[Mm]eta-[Ee]xternal[Aa]gent|[Mm]eta-[Ee]xternal[Ff]etcher|CCBot).*',
                },
            ],
        },
        {
            source: '/blog/:category/:slug',
            has: [
                { type: 'query', key: 'tag' },
                { type: 'header', key: 'x-nextjs-data' },
            ],
        },
    ],
};
