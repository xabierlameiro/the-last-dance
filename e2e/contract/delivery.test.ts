import type { Page, Request } from '@playwright/test';
import { expect, test, waitForHydration } from '../fixtures';
import { PAGES } from './pages';

/** What a visit downloads. */

/** Compressed bytes of JavaScript the home may fetch with an empty cache. It fetches about 290,000. */
const SCRIPT_BUDGET = 310_000;
/** Prefetches start when the browser is idle, after `load`, and nothing on the page says they are over. */
const idle = (page: Page) =>
    // eslint-disable-next-line sonarjs/no-fixed-wait-in-tests -- the claim is about a stretch of time
    page.waitForTimeout(4000);

test('the home stays within its JavaScript budget', async ({ page }) => {
    const finished: Request[] = [];
    page.on('requestfinished', (request) => {
        if (/\/_next\/static\/.*\.js$/.test(request.url())) finished.push(request);
    });

    await page.goto('/', { waitUntil: 'load' });
    await idle(page);

    // Bodies only: HTTP/2 compresses the headers away, and a local server does not.
    const bytes = new Map<string, number>();
    for (const request of finished) {
        const { responseBodySize } = await request.sizes();
        // A prefetched file is requested again when it runs, for free.
        bytes.set(request.url(), Math.max(responseBodySize, bytes.get(request.url()) ?? 0));
    }
    const files = [...bytes].sort(([, a], [, b]) => b - a);
    const total = files.reduce((sum, [, size]) => sum + size, 0);

    expect(files.length).toBeGreaterThan(0);
    expect(total, files.map(([url, size]) => `${size} ${url}`).join('\n')).toBeLessThanOrEqual(SCRIPT_BUDGET);
});

// Every prefetch that misses the CDN is a render on the server, so a page only asks for the link that the visitor
// points at. And once: a prefetch the router cannot reuse is sent again and again while its link is on screen. A
// first visit, because on a reload the browser itself asks for each cached answer once more to refresh it.
for (const { name, path } of PAGES.filter(({ name }) => /^(?:home|post)-/.test(name))) {
    test(`${name} prefetches the link pointed at, once, and nothing before`, async ({ page }) => {
        const requests: string[] = [];
        page.on('request', (request) => {
            const url = new URL(request.url());
            const isData = url.pathname.startsWith('/_next/data/') || url.searchParams.has('_rsc');
            // The router also checks the page's own data once with a HEAD, which is not a prefetch.
            if (isData && request.method() === 'GET') requests.push(request.url());
        });
        await page.goto(path);
        await waitForHydration(page);
        await idle(page);

        expect(requests).toEqual([]);

        await page.locator('a[href$="/settings"]').first().hover();
        await idle(page);

        // The tree of the page and the page, however many slots the desktop has.
        expect(requests).toHaveLength(2);
        expect(requests.filter((url) => !new URL(url).pathname.endsWith('/settings'))).toEqual([]);
        expect(requests.filter((url, index) => requests.indexOf(url) !== index)).toEqual([]);
    });
}
