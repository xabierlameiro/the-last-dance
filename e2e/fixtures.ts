import { test as base, expect, type Page } from '@playwright/test';
import { CONSENT_DENIED, CONSENT_STORAGE_KEY } from './visual/support';

/**
 * SDD-L10-T2. A per-test page, with the consent notification already answered.
 *
 * `landing-page.test.ts` used to create one `Page` in `beforeAll` and share it across every test in
 * the file. That made the suite order-dependent — "should open the modal again" only made sense
 * after the test before it had clicked something — while `playwright.config.ts` declares no serial
 * mode, so Playwright was free to shard or reorder them. It also meant one test's leftover DOM state
 * silently became the next test's precondition, which is the failure mode where a suite goes green
 * for the wrong reason.
 *
 * Using Playwright's own `page` fixture gives each test a fresh context. The only shared setup is
 * the consent answer, which every test needs and no test is about.
 */

export const test = base.extend({
    page: async ({ page }, use) => {
        // 'denied' so the suite never opts itself into analytics.
        //
        // The argument is an object rather than the `[key, choice]` array this used to be. An array
        // literal infers as `string[]`, so under `noUncheckedIndexedAccess` both destructured names
        // arrive as `string | undefined` and `setItem` rejects them — a complaint with no defect
        // behind it, since the array is written right here. Naming the fields removes the indexing
        // instead of asserting it away, and reads better at the call site besides.
        await page.addInitScript(
            ({ key, choice }) => window.localStorage.setItem(key, choice),
            { key: CONSENT_STORAGE_KEY, choice: CONSENT_DENIED }
        );
        await use(page);
    },
});

/** The header clock is empty until the page hydrates, so its text says that clicks work from here on. */
export const waitForHydration = (page: Page) =>
    expect(page.locator('[class*="dateAndHour"]')).not.toHaveAttribute('data-pending');

/**
 * A window by its app, or the one in front. Several are in the page at once, and role queries also see what is
 * inside the `inert` ones, so a test always says which window it reads.
 */
export const windowOf = (page: Page, app: string) => page.locator(`[data-testid="dialog"][data-app="${app}"]`);
export const frontWindow = (page: Page) => page.locator('[data-testid="dialog"][data-front="true"]');
export const sheetOf = (page: Page) => page.getByTestId('sheet');

type Marked = Window & { sameDocument?: boolean; clockWentBack?: boolean };

/** Marks the document, and records any moment in which the header clock is empty again. */
export const watchDocument = async (page: Page) => {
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

export const expectSameDocument = async (page: Page) => {
    expect(
        await page.evaluate(() => {
            const { sameDocument, clockWentBack } = window as Marked;
            return { sameDocument, clockWentBack };
        })
    ).toEqual({ sameDocument: true, clockWentBack: false });
};

export { expect };
