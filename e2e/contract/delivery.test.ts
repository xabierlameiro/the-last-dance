import type { Page } from '@playwright/test';
import { expect, test, waitForHydration } from '../fixtures';
import { PAGES } from './pages';

/** What a visit downloads. */

/** Compressed bytes of JavaScript the home may fetch with an empty cache. It fetches about 280,000. */
const SCRIPT_BUDGET = 380_000;
/** Prefetches start when the browser is idle, after `load`, and nothing on the page says they are over. */
const idle = (page: Page) =>
    // eslint-disable-next-line sonarjs/no-fixed-wait-in-tests -- the claim is about a stretch of time
    page.waitForTimeout(4000);

test('the home stays within its JavaScript budget', async ({ page, context }) => {
    const client = await context.newCDPSession(page);
    const scripts = new Map<string, { url: string; bytes: number }>();
    await client.send('Network.enable');
    client.on('Network.responseReceived', ({ requestId, response }) => {
        const { pathname } = new URL(response.url);
        // By name, not by type: a prefetched file travels as "Other" and is free when it is executed.
        if (/^\/_next\/.*\.js$/.test(pathname)) scripts.set(requestId, { url: pathname, bytes: 0 });
    });
    client.on('Network.loadingFinished', ({ requestId, encodedDataLength }) => {
        const script = scripts.get(requestId);
        if (script) script.bytes = encodedDataLength;
    });

    await page.goto('/', { waitUntil: 'load' });
    await idle(page);

    const files = [...scripts.values()].sort((a, b) => b.bytes - a.bytes);
    const total = files.reduce((sum, { bytes }) => sum + bytes, 0);
    test.info().annotations.push({ type: 'JavaScript', description: `${total} bytes in ${files.length} files` });

    expect(files.length).toBeGreaterThan(0);
    expect(total, files.map(({ url, bytes }) => `${bytes} ${url}`).join('\n')).toBeLessThanOrEqual(SCRIPT_BUDGET);
});

// A prefetch the router cannot reuse is sent again and again while its link is on screen. A first visit,
// because on a reload the browser itself asks for each cached answer once more to refresh it.
for (const { name, path } of PAGES.filter(({ name }) => /^(?:home|post)-/.test(name))) {
    test(`${name} does not repeat a prefetch while it is idle`, async ({ page }) => {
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

        expect(requests.length).toBeGreaterThan(0);
        expect(requests.filter((url, index) => requests.indexOf(url) !== index)).toEqual([]);
    });
}
