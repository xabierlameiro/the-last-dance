/**
 * Data behind /next-leak. Every figure here is copied from the next-leak README and its docs as they stood on
 * `checkedAt`, never rounded or extrapolated: the page is only worth citing if a reader can find the
 * same number in the tool's own repository. Update this file, and the date, when they change.
 *
 * Route names, measurements, retainer chains and issue rows are data, not copy. They stay in English
 * in every locale, the way the CLI prints them, and are kept out of the message catalogues.
 */

export type Verdict = 'stable' | 'leak' | 'saturating' | 'pressure' | 'inconclusive' | 'failed';

export type RouteResult = {
    route: string;
    verdict: Verdict;
    slope: string;
    /** Heap after a forced GC, once per cycle, in MB. */
    samples: number[];
    /** The object at the head of the retainer chain, as the table cell shows it. */
    holder?: string;
    retainer?: string;
};

export type IssueRow = {
    issue: number;
    what: string;
    measured: string;
    state:
        | { kind: 'fixed'; version: string }
        | { kind: 'closed' }
        | { kind: 'open'; fixProposed?: { label: string; url: string } };
};

export const VERDICTS: Verdict[] = ['stable', 'leak', 'saturating', 'pressure', 'inconclusive', 'failed'];

const exampleRoutes: RouteResult[] = [
    {
        route: '/api/heap',
        verdict: 'leak',
        slope: '+4.70 MB/1000 req',
        samples: [28.7, 40.3, 59.0, 75.8, 75.9, 101.2, 101.2, 139.0, 139.0],
        holder: 'TimeoutsManager#object',
        retainer:
            'grown [object] Array 112.5 MB — TimeoutsManager#object[.resources] <- system / Context#object[.timeoutsManager] <- destroy#closure[.context] <- ResourceManager#object[.properties] <- IntervalsManager#object[.map]',
    },
    {
        route: '/',
        verdict: 'stable',
        slope: '+0.02 MB/1000 req',
        samples: [40.9, 35.3, 35.3, 35.4],
    },
    {
        route: '/convenio',
        verdict: 'stable',
        slope: '+0.02 MB/1000 req',
        samples: [36.3, 37.0, 37.1, 37.1],
    },
];

export type RealAppRow = {
    app: string;
    discovered: number;
    measured: number;
    notSelected: number;
    skipped: number;
    failed: number;
    seconds: number;
    /** As the run printed them; empty when no route answered and nothing was measured. */
    verdicts: string;
};

/** The ten runs of docs/real-apps.md: each app built as it ships, one `--ci` run, no config file, 4 cores. */
const realApps: RealAppRow[] = [
    {
        app: 'mui-docs',
        discovered: 522,
        measured: 30,
        notSelected: 492,
        skipped: 0,
        failed: 0,
        seconds: 1776,
        verdicts: '16 saturating, 8 pressure, 6 stable',
    },
    {
        app: 'supabase-www',
        discovered: 134,
        measured: 10,
        notSelected: 82,
        skipped: 37,
        failed: 5,
        seconds: 2074,
        verdicts: '5 saturating, 3 stable, 2 inconclusive',
    },
    {
        app: 'heroui-docs',
        discovered: 49,
        measured: 26,
        notSelected: 11,
        skipped: 12,
        failed: 0,
        seconds: 1811,
        verdicts: '26 pressure',
    },
    {
        app: 'chakra-www',
        discovered: 32,
        measured: 22,
        notSelected: 4,
        skipped: 6,
        failed: 0,
        seconds: 1686,
        verdicts: '9 stable, 13 saturating',
    },
    {
        app: 'turborepo-docs',
        discovered: 30,
        measured: 10,
        notSelected: 0,
        skipped: 9,
        failed: 11,
        seconds: 1025,
        verdicts: '5 stable, 5 saturating',
    },
    {
        app: 'nodejs-org',
        discovered: 9,
        measured: 8,
        notSelected: 0,
        skipped: 1,
        failed: 0,
        seconds: 2087,
        verdicts: '3 stable, 3 saturating, 2 pressure',
    },
    {
        app: 'leerob-site',
        discovered: 5,
        measured: 5,
        notSelected: 0,
        skipped: 0,
        failed: 0,
        seconds: 225,
        verdicts: '5 stable',
    },
    {
        app: 'react-dev',
        discovered: 5,
        measured: 4,
        notSelected: 0,
        skipped: 1,
        failed: 0,
        seconds: 528,
        verdicts: '3 stable, 1 saturating',
    },
    {
        app: 'lobe-chat',
        discovered: 57,
        measured: 0,
        notSelected: 0,
        skipped: 23,
        failed: 34,
        seconds: 16,
        verdicts: '',
    },
    {
        app: 'ai-chatbot',
        discovered: 19,
        measured: 0,
        notSelected: 0,
        skipped: 18,
        failed: 1,
        seconds: 3,
        verdicts: '',
    },
];

const issues: IssueRow[] = [
    {
        issue: 97938,
        what: 'use cache / cacheComponents: AbortSignal.any composites never released',
        measured:
            '+705 KB per request on 16.3.3, flat on 16.2.6; bisected to 16.3.0-canary.107 → 16.3.0 (16 commits, one of them #96426)',
        state: { kind: 'fixed', version: '16.3.5' },
    },
    {
        issue: 100492,
        what: 'Default use cache handler keeps a 64 KB Buffer-pool slab alive per small entry, so cacheMaxMemorySize undercounts what it holds',
        measured:
            'external memory +9.85 MB/1000 req on 16.4.1, +10.72 on 16.4.6, +3.13 on 16.5.0-canary.61; +1.51 with an exact-size handler',
        state: {
            kind: 'open',
            fixProposed: { label: '#100503', url: 'https://github.com/vercel/next.js/pull/100503' },
        },
    },
    {
        issue: 99983,
        what: 'next dev retains memory on every App Router render',
        measured:
            'next-leak dev, Node 24.22: / +50.78 MB/1000 renders and /dynamic +67.19 on 16.4.6, almost all of it external memory',
        state: { kind: 'open' },
    },
    {
        issue: 100064,
        what: 'Turbopack next build spawns a webpack-loader pool per loader chain × context: hundreds of Node processes',
        measured:
            '2 pool processes and 1.72 GiB on 16.3.8; 55–59 and 4.8–5.0 GiB on 16.4.0–16.4.2; 2 and 1.68 GiB on 16.4.3 (not reproducible from 16.4.3)',
        state: { kind: 'open' },
    },
    {
        issue: 97802,
        what: 'Turbopack compilation saturates the container before rendering anything',
        measured: 'cold build peak 5,161 MB on 16.4.0-canary.33 and 5,279 MB on canary.35 (next-leak build)',
        state: { kind: 'open' },
    },
    {
        issue: 84884,
        what: "axios + AbortSignal in middleware: a reference cycle through undici's Request finalizer",
        measured:
            '+17.02 MB/1000 req on 16.3.5 (Node 24.18), +4.62 (Node 24.21), +17.07 (Node 22.23); +0.97 and flattening with scope hoisting off',
        state: { kind: 'open' },
    },
    {
        issue: 98707,
        what: 'next dev: a route handler compiled after N pages costs ~16 MB × N',
        measured: '851 MB on 16.3.0-canary.100, 2,354 MB on canary.101, 1,704 MB on 16.3.5',
        state: { kind: 'closed' },
    },
    {
        issue: 100367,
        what: 'next dev: every server reload through deleteCache keeps the previous compilation alive',
        measured:
            'next-leak dev --edits 30 on 16.5.0-canary.17: heap +600.8 MB with --no-server-fast-refresh (+26.9 MB per page edit), +3.3 MB with server HMR on',
        state: { kind: 'open' },
    },
    {
        issue: 98561,
        what: "after() with a promise that never settles keeps the request's async context",
        measured:
            '+1000 MB of external memory per 1000 requests (1 MiB per request), the same on 16.4.0-canary.26, 16.5.1 and 16.6.0-canary.6',
        state: { kind: 'open' },
    },
    {
        issue: 99077,
        what: 'partialPrefetching: a timer scheduled during render keeps the render until it fires',
        measured: '4.9 MB retained per request with the flag on, 0.58 MB with it off (16.5.1)',
        state: { kind: 'open' },
    },
    {
        issue: 96533,
        what: 'ISR revalidation holds RSC buffers between collections',
        measured: '4–5 MB of arrayBuffers held vs 0.32 MB retained',
        state: { kind: 'open' },
    },
    {
        issue: 92287,
        what: 'Cache Components: unbounded arrayBuffers under load',
        measured: '37.5 MB of arrayBuffers held between collections, 37x what it retains (16.3.1)',
        state: { kind: 'open' },
    },
    {
        issue: 89091,
        what: 'zlib retention on mid-stream aborts',
        measured: '+42.5 MB/1000 aborted req on 16.1.5; +0.03 on 16.3.1',
        state: { kind: 'closed' },
    },
    {
        issue: 95094,
        what: 'Middleware setTimeout ids retained by the sandbox',
        measured: '112 MB retained; flat after the fix',
        state: { kind: 'fixed', version: '16.3.0' },
    },
    {
        issue: 94890,
        what: "Router LRU cache doesn't count its keys",
        measured: '26.7 → 71.9 MB',
        state: { kind: 'fixed', version: '16.3.0' },
    },
    {
        issue: 94919,
        what: 'Retention on client aborts',
        measured: '39 → 139 MB',
        state: { kind: 'fixed', version: '16.3.0' },
    },
];

export const nextLeak = {
    /** The release the figures below come from. The page heading shows the latest one, read from npm. */
    checkedVersion: '0.38.4',
    checkedAt: '2026-12-21',
    install: 'npx next-leak .',
    ritual: 'warm-up → forced GC → baseline snapshot → [load → idle → GC → sample] ×4 → snapshot',
    buildCommand: 'npx next-leak build .',
    devCommand: 'npx next-leak dev .',
    repository: 'https://github.com/xabierlameiro/next-leak',
    npm: 'https://www.npmjs.com/package/next-leak',
    /**
     * A third-party reader for the npm registry. It is listed because it shows what npmjs.com does
     * not put on one screen — install size, the dependency tree, the vulnerability count and the
     * download history — and it needs no account. It is NOT in the JSON-LD `sameAs`: that field
     * claims a profile belongs to the project, and this one belongs to whoever runs npmx.
     */
    npmx: 'https://npmx.dev/package/next-leak',
    /** The table of verified issues. */
    verifiedDocs: 'https://github.com/xabierlameiro/next-leak/blob/main/docs/verified.md',
    newIssue: 'https://github.com/xabierlameiro/next-leak/issues',
    /** Healthy routes on production apps (PPR, MDX, Auth.js, Sentry, i18n), none called a leak (next-leak docs/accuracy.md). */
    healthyRoutes: 25,
    post: {
        en: {
            href: '/blog/nextjs/nextjs-memory-leak-in-production',
            title: 'How to find a Next.js memory leak in production',
        },
        es: {
            href: '/blog/nextjs/fuga-de-memoria-nextjs-en-produccion',
            title: 'Cómo encontrar una fuga de memoria de Next.js en producción',
        },
        gl: {
            href: '/blog/nextjs/fuga-de-memoria-nextjs-en-producion',
            title: 'Como atopar unha fuga de memoria de Next.js en produción',
        },
    },
    /**
     * A real run against the reproduction for vercel/next.js#95094, which Next 16.3.0 fixed. The
     * README printed it until 0.38.2: https://github.com/xabierlameiro/next-leak/tree/v0.38.2#readme
     */
    exampleRun: {
        issue: 95094,
        fixedIn: '16.3.0',
        routes: exampleRoutes,
        /** The same app before and after the workaround from the thread, identical parameters. */
        proof: { found: '28.7 → 138.9 MB', cycles: 8, workaround: 'clearTimeout(id)', after: '27.8 → 25.6 MB' },
    },
    /**
     * The #97938 bisect, from the README's bisect section: the stable releases bound the change to a
     * whole minor cycle, the canaries in between narrow it to one release.
     */
    bisect: {
        command: "npx next-leak bisect . --next 16.2.6..16.3.3 --routes '/[slug]'",
        issue: 97938,
        stable: { lastGood: '16.2.12', firstBad: '16.3.0', commits: '1,728' },
        canary: { count: 107, lastGood: '16.3.0-canary.107', firstBad: '16.3.0', commits: 16 },
        cause: { label: '#96426', url: 'https://github.com/vercel/next.js/pull/96426' },
        post: {
            en: { href: '/blog/nextjs/nextjs-16-3-0-use-cache-leak-bisect' },
            es: { href: '/blog/nextjs/fuga-memoria-nextjs-16-3-0-bisect' },
            gl: { href: '/blog/nextjs/fuga-de-memoria-nextjs-16-3-0-bisect' },
        },
    },
    /** The #97464 reproduction, 2,504 prerendered pages. */
    build: {
        issue: 97464,
        pages: 2504,
        leaking: { version: '16.3.3', runs: [1617, 1525], fixedIn: '16.3.5', sameFixAs: 97938 },
        healthy: { version: '16.2.12', perPage: '0.05 MB' },
        parent: { from: '1.43 GB', to: '0.10 GB' },
    },
    /** `--quick` and `--ci` stop starting routes after this many minutes unless `--budget` says otherwise. */
    budgetMinutes: 30,
    realApps: {
        from: '2026-12-09',
        to: '2026-12-10',
        reports: 'https://github.com/xabierlameiro/next-leak/blob/main/docs/real-apps.md',
        rows: realApps,
    },
    issues,
};

export const nextJsIssueUrl = (issue: number) => `https://github.com/vercel/next.js/issues/${issue}`;
