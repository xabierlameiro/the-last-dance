import type { Page } from '@playwright/test';
import { expect, frontWindow, test, waitForHydration, windowOf } from './fixtures';
import { MOBILE_VIEWPORT } from './visual/targets';

/** The Bitcoin window, with the invented figures that `bitcoin-api.ts` serves. */

const list = (page: Page) => page.getByRole('navigation', { name: 'Bitcoin and its signals' });
const row = (page: Page, name: RegExp) => list(page).getByRole('link', { name });
const heading = (page: Page, name: RegExp) => page.getByRole('heading', { level: 2, name });

const open = async (page: Page, path = '/bitcoin') => {
    await page.goto(path);
    await waitForHydration(page);
};

test('the server HTML has every figure and neither the address nor the token', async ({ request }) => {
    const response = await request.get('/bitcoin');
    const html = await response.text();

    for (const text of ['$95,517', 'ETF flows', 'Hash ribbon', 'cryptoetf.today']) expect(html).toContain(text);
    const scripts = [...html.matchAll(/\/_next\/static\/[^"\\]+\.js/g)].map(([path]) => path);
    expect(scripts.length).toBeGreaterThan(0);
    const code = await Promise.all([...new Set(scripts)].map(async (path) => (await request.get(path)).text()));
    for (const text of [html, ...code]) expect(text).not.toMatch(/127\.0\.0\.1:8799|Bearer |BTC_INTEL/);
    // Made by the build: no server has to start for it.
    expect(response.headers()['cache-control']).toContain('s-maxage=31536000');
});

test('the way back undoes the choice', async ({ page }) => {
    await open(page);
    await expect(heading(page, /^Bitcoin/)).toBeVisible();

    await row(page, /^MVRV/).click();
    await expect(page).toHaveURL(/#mvrv$/);
    await expect(heading(page, /^MVRV/)).toBeVisible();
    await expect(heading(page, /^Bitcoin/)).toBeHidden();

    await page.goBack();
    await expect(heading(page, /^Bitcoin/)).toBeVisible();
});

test('a detail opens at its top', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 600 });
    await open(page);
    await page.getByRole('link', { name: 'Invented headline number 4' }).scrollIntoViewIfNeeded();
    const etf = heading(page, /^ETF flows/);
    await row(page, /^ETF flows/).click();

    await expect(etf).toBeInViewport({ ratio: 1 });
});

test('the arrows go through the list without filling the history', async ({ page }) => {
    await open(page);
    const before = await page.evaluate(() => window.history.length);
    await row(page, /^Bitcoin/).focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');

    await expect(row(page, /^Dollar index/)).toBeFocused();
    await expect(heading(page, /^Dollar index/)).toBeVisible();
    expect(await page.evaluate(() => window.history.length)).toBe(before);
});

test('the chart reads the day under the pointer', async ({ page }) => {
    await open(page);
    const chart = page.getByRole('slider', { name: 'Bitcoin. BTC / USD' });
    await chart.hover({ position: { x: 5, y: 60 } });

    await expect(chart).toHaveText(/^\w{3} \d+: \$[\d,]+$/);
});

test('the window has its own place in the Dock', async ({ page }) => {
    await open(page, '/');
    await page.getByTestId('bitcoin').getByRole('link').click();

    await expect(page).toHaveURL(/\/bitcoin$/);
    await expect(frontWindow(page)).toHaveAttribute('data-app', 'bitcoin');
    await expect(page.getByTestId('bitcoin')).toHaveClass(/running/);
});

test.describe('On a phone', () => {
    test.use({ viewport: MOBILE_VIEWPORT, hasTouch: true });

    test('the list comes first, and the focus follows to the detail and back', async ({ page }) => {
        await open(page);
        await expect(list(page)).toBeVisible();
        await expect(page.getByText('Verdict: neutral').first()).toBeVisible();
        await expect(heading(page, /^Bitcoin/)).toBeHidden();

        await row(page, /^Fed liquidity/).press('Enter');
        await expect(heading(page, /^Fed liquidity/)).toBeFocused();
        await expect(list(page)).toBeHidden();

        await page.getByRole('link', { name: 'All signals' }).press('Enter');
        await expect(row(page, /^Fed liquidity/)).toBeFocused();
    });

    test('late data is said over the list and over a detail', async ({ page }) => {
        await page.clock.setFixedTime('2026-12-23T12:00:00Z');
        await open(page);
        const notice = page.getByRole('status').filter({ hasText: 'since Dec 22, 15:00 UTC' });
        await expect(notice).toBeVisible();

        await row(page, /^MVRV/).click();
        await expect(notice).toBeVisible();
    });

    for (const slug of ['', '#bitcoin', '#etf-flows', '#technical', '#outlook', '#sources']) {
        test(`nothing overflows sideways at ${slug || 'the list'}`, async ({ page }) => {
            await page.setViewportSize({ width: 320, height: 640 });
            await open(page, `/bitcoin${slug}`);

            const wider = await windowOf(page, 'bitcoin').evaluate((dialog) => {
                const edge = dialog.getBoundingClientRect().right;
                return [...dialog.querySelectorAll('*:not(.visuallyHidden)')]
                    .filter((element) => element.getBoundingClientRect().right > edge + 1)
                    .map((element) => element.outerHTML.slice(0, 120));
            });
            expect(wider).toEqual([]);
        });
    }
});
