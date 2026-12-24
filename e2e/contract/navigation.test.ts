import type { Page } from '@playwright/test';
import { THEME_STORAGE_KEY } from '../../src/constants/theme';
import { expect, test, waitForHydration } from '../fixtures';
import { MOBILE_VIEWPORT } from '../visual/targets';

/** What the desktop keeps while the reader moves around: the document, the clock, the theme, the panels. */

type Marked = Window & { sameDocument?: boolean; clockWentBack?: boolean };

/** Marks the document, and records any moment in which the header clock is empty again. */
const watchDocument = async (page: Page) => {
    await waitForHydration(page);
    await page.evaluate(() => {
        const marked = window as Marked;
        marked.sameDocument = true;
        marked.clockWentBack = false;
        new MutationObserver(() => {
            if (document.querySelector('header [data-pending]')) marked.clockWentBack = true;
        }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-pending'] });
    });
};

const expectSameDocument = async (page: Page) => {
    expect(
        await page.evaluate(() => {
            const { sameDocument, clockWentBack } = window as Marked;
            return { sameDocument, clockWentBack };
        })
    ).toEqual({ sameDocument: true, clockWentBack: false });
};

const languagePanel = (page: Page) => page.locator('#lang');
const openLanguagePanel = (page: Page) => page.locator('img[src*="lang"]').click();

const goToSettingsAndSwitchToGalician = async (page: Page) => {
    await page.getByTestId('settings').click();
    await expect(page).toHaveURL(/\/es\/settings$/);
    await openLanguagePanel(page);
    await languagePanel(page).selectOption('gl');
    await expect(page).toHaveURL(/\/gl\/settings$/);
};

test.describe('Client state', () => {
    test('survives a language change and the way back', async ({ page }) => {
        await page.goto('/es');
        await watchDocument(page);

        await goToSettingsAndSwitchToGalician(page);
        await expect(page.locator('html')).toHaveAttribute('lang', 'gl');
        await expect(languagePanel(page)).toHaveValue('gl');
        await expectSameDocument(page);

        await page.goBack();
        await expect(page).toHaveURL(/\/es\/settings$/);
        await expect(page.locator('html')).toHaveAttribute('lang', 'es');
        await expect(languagePanel(page)).toHaveValue('es');
        await expectSameDocument(page);
    });

    test('keeps the dark theme in a history jump across languages', async ({ page }) => {
        await page.addInitScript((key) => window.localStorage.setItem(key, 'dark'), THEME_STORAGE_KEY);
        await page.goto('/es');
        await watchDocument(page);
        await goToSettingsAndSwitchToGalician(page);

        await page.evaluate(() => window.history.go(-2));

        await expect(page).toHaveURL(/\/es$/);
        await expect(page.locator('html')).toHaveAttribute('lang', 'es');
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        await expectSameDocument(page);
    });

    test('closes the language panel when Settings is left', async ({ page }) => {
        await page.goto('/settings');
        await watchDocument(page);
        await openLanguagePanel(page);
        await expect(languagePanel(page)).toBeVisible();

        await page.getByTestId('home').click();
        await expect(page).toHaveURL(/\/$/);
        await page.getByTestId('settings').click();
        await expect(page).toHaveURL(/\/settings$/);

        await expect(page.locator('img[src*="lang"]')).toBeVisible();
        await expect(languagePanel(page)).toHaveCount(0);
        await expectSameDocument(page);
    });

    test('keeps the document from tag to post', async ({ page }) => {
        await page.goto('/blog');
        await watchDocument(page);

        await page.getByTestId('nav-list').nth(1).locator('a[title="node"]').click();
        await expect(page).toHaveURL(/\?tag=node$/);
        const heading = await page.getByRole('heading', { level: 1 }).textContent();
        await page.getByTestId('post-list').locator('li:not([class*="selected"]) a').first().click();

        await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(String(heading));
        await expect(page).toHaveURL(/\?tag=node$/);
        await expectSameDocument(page);
    });

    test('opens a post at the top from halfway down another one', async ({ page }) => {
        await page.goto('/blog');
        // The article gets 16px shorter when it hydrates: the server does not know which screens have no ad.
        await expect(page.locator('[class*="blog_mdx"]').getByTestId('loading')).toHaveCount(0);
        const body = page.locator('[class*="blog_body"]');
        await body.evaluate((element) => element.scrollTo(0, 400));
        await expect.poll(() => body.evaluate((element) => element.scrollTop)).toBe(400);

        const heading = await page.getByRole('heading', { level: 1 }).textContent();
        await page.getByTestId('post-list').locator('li:not([class*="selected"]) a').first().click();

        await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(String(heading));
        await expect.poll(() => body.evaluate((element) => element.scrollTop)).toBe(0);
    });

    for (const [name, list] of [
        ['a post', 'post-list'],
        ['a tag', 'nav-list'],
    ] as const) {
        test(`keeps the window around when ${name} opens from the keyboard`, async ({ page }) => {
            await page.setViewportSize({ width: 1280, height: 420 });
            await page.goto('/blog/nextjs/dark-theme');
            await watchDocument(page);
            const link = page.getByTestId(list).last().locator('li a:not([class*="selected"])').last();
            const url = page.url();
            await link.evaluate((element) => element.setAttribute('data-kept', ''));
            await link.focus();
            const kept = page.locator('[data-kept]');
            const top = await kept.evaluate((element) => element.getBoundingClientRect().top);
            await page.keyboard.press('Enter');

            await expect(page).not.toHaveURL(url);
            await expect(page.locator('nav [class*="selected"]').first()).toBeVisible();
            if (name === 'a tag') await expect(kept).toHaveClass(/selected/);
            await expect(kept).toBeFocused();
            expect(await kept.evaluate((element) => element.getBoundingClientRect().top)).toBe(top);
            await expectSameDocument(page);
        });
    }

    test('keeps the window around between legal documents', async ({ page }) => {
        await page.goto('/legal/privacy-policy');
        const link = page.getByTestId('dialog').locator('nav a[href="/legal/cookies-policy"]');
        await link.focus();
        await page.keyboard.press('Enter');

        await expect(page).toHaveURL(/cookies-policy$/);
        await expect(link).toHaveAttribute('aria-current', 'page');
        await expect(link).toBeFocused();
    });

    test('keeps the focus on the language selector', async ({ page }) => {
        await page.goto('/settings');
        await page.locator('img[src*="lang"]').click();
        await languagePanel(page).focus();
        await languagePanel(page).selectOption('es');

        await expect(page).toHaveURL(/\/es\/settings$/);
        await expect(languagePanel(page)).toBeFocused();
    });
});

test.describe('Dock', () => {
    for (const name of ['settings', 'terminal', 'bitcoin', 'legal', 'home']) {
        test(`opens ${name} without reloading`, async ({ page }) => {
            await page.goto(name === 'home' ? '/settings' : '/');
            await watchDocument(page);

            const link = page.getByTestId(name).getByRole('link');
            const href = String(await link.getAttribute('href'));
            await link.click();

            await expect(page).toHaveURL(href);
            await expect(page.getByTestId('dialog')).toBeVisible();
            await expectSameDocument(page);
        });
    }
});

test.describe('Side panels of a post', () => {
    test.use({ viewport: MOBILE_VIEWPORT });

    test('open one at a time from their handles', async ({ page }) => {
        await page.goto('/blog');
        await watchDocument(page);
        const [categories, posts] = [0, 1].map((index) => page.locator('button[data-testid="sides-shift"]').nth(index));

        await expect(categories!).toHaveAttribute('aria-expanded', 'false');
        await expect(posts!).toHaveAttribute('aria-expanded', 'false');
        // From the keyboard: the two handles sit on the same spot, so a click only reaches the second.
        await categories!.press('Enter');
        await expect(categories!).toHaveAttribute('aria-expanded', 'true');
        await expect(posts!).toHaveAttribute('aria-expanded', 'false');
        await categories!.press('Enter');
        await posts!.press('Enter');
        await expect(categories!).toHaveAttribute('aria-expanded', 'false');
        await expect(posts!).toHaveAttribute('aria-expanded', 'true');

        const url = page.url();
        await page.getByTestId('post-list').locator('li:not([class*="selected"]) a').first().click();
        await expect(page).not.toHaveURL(url);
        await expect(posts!).toHaveAttribute('aria-expanded', 'true');
        await expectSameDocument(page);
    });
});
