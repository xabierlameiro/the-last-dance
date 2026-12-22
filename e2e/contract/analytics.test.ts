import { expect, test, type Page } from '@playwright/test';
import { CONSENT_STORAGE_KEY } from '../visual/support';

/**
 * Consent Mode v2: every signal that identifies a visitor starts denied, and the tag loads once per
 * document. `playwright.config.ts` builds with a measurement id that belongs to nobody, and no test
 * lets the request leave the machine.
 */

type Command = [name: string, action?: unknown, values?: unknown];

const GRANTED = {
    ad_storage: 'granted',
    ad_user_data: 'granted',
    ad_personalization: 'granted',
    analytics_storage: 'granted',
};

/** Answers for Google with a script that keeps what `dataLayer` held when the tag arrived. */
const serveTag = async (page: Page) => {
    let loads = 0;
    await page.route('https://www.googletagmanager.com/gtag/js**', async (route) => {
        loads += 1;
        await route.fulfill({
            contentType: 'text/javascript',
            body: 'window.beforeTag = JSON.stringify(window.dataLayer.map((command) => [...command]));',
        });
    });
    return () => loads;
};

const commandsBeforeTag = async (page: Page): Promise<Command[]> => {
    const recorded = await page.waitForFunction(() => (window as Window & { beforeTag?: string }).beforeTag);
    return JSON.parse(String(await recorded.jsonValue())) as Command[];
};

test('a first visit denies every signal before the tag loads', async ({ page }) => {
    await serveTag(page);
    await page.goto('/');

    const consent = (await commandsBeforeTag(page)).filter(([name]) => name === 'consent');
    expect(consent).toEqual([
        [
            'consent',
            'default',
            {
                ad_storage: 'denied',
                ad_user_data: 'denied',
                ad_personalization: 'denied',
                analytics_storage: 'denied',
                functionality_storage: 'granted',
                security_storage: 'granted',
                wait_for_update: 500,
            },
        ],
    ]);
});

test('a stored yes is replayed before the tag loads', async ({ page }) => {
    await page.addInitScript((key) => window.localStorage.setItem(key, 'granted'), CONSENT_STORAGE_KEY);
    await serveTag(page);
    await page.goto('/');

    const [first, second] = await commandsBeforeTag(page);
    expect(first?.slice(0, 2)).toEqual(['consent', 'default']);
    expect(second).toEqual(['consent', 'update', GRANTED]);
});

test('the tag loads once while the reader moves around', async ({ page }) => {
    const loads = await serveTag(page);
    await page.goto('/');
    await commandsBeforeTag(page);

    for (const name of ['settings', 'legal', 'home']) {
        const link = page.getByTestId(name).getByRole('link');
        const href = String(await link.getAttribute('href'));
        await link.click();
        await expect(page).toHaveURL(href);
    }

    expect(loads()).toBe(1);
    const commands = await page.evaluate(() =>
        (window as unknown as { dataLayer: ArrayLike<unknown>[] }).dataLayer.map((command) => command[0])
    );
    expect(commands.filter((name) => name === 'config')).toHaveLength(1);
});

test('each metric is sent once however many times the language changes', async ({ page }) => {
    await serveTag(page);
    await page.goto('/settings');
    await commandsBeforeTag(page);
    await page.locator('img[src*="lang"]').click();
    for (const lang of ['es', 'gl', 'es']) {
        await page.locator('#lang').selectOption(lang);
        await expect(page).toHaveURL(new RegExp(`/${lang}/settings$`));
    }
    const sent = () =>
        page.evaluate(() =>
            (window as unknown as { dataLayer: ArrayLike<unknown>[] }).dataLayer
                .filter((command) => command[0] === 'event')
                .map((command) => command[1])
        );
    await expect.poll(sent).toEqual(expect.arrayContaining(['TTFB', 'FCP']));
    expect((await sent()).filter((name) => name === 'TTFB')).toHaveLength(1);
});
