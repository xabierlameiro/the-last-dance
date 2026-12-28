import type { Page } from '@playwright/test';
import { expect, test } from '../fixtures';
import { recordHead, SINGLE_TAGS, singleTags, tagsOutsideHead } from './head';
import { PAGES } from './pages';
import { messages } from '../../src/intl/translations';

/**
 * The tags each page serves, recorded in `recorded/head/`. A change to a title or a description is a
 * change to what Google shows, so it has to appear in the diff. After an intended one:
 *
 *     npx playwright test e2e/contract/head.test.ts --update-snapshots
 */
for (const { name, path } of PAGES) {
    test(`${name} serves its recorded head`, async ({ request, baseURL }) => {
        const html = await (await request.get(path)).text();

        expect(tagsOutsideHead(html)).toEqual([]);
        expect(recordHead(html, String(baseURL))).toMatchSnapshot(['head', `${name}.txt`]);
    });
}

/** What react-intl writes when a page did not get one of its messages. */
for (const { name, path } of PAGES) {
    test(`${name} has every text it shows`, async ({ request }) => {
        const html = await (await request.get(path)).text();

        expect(Object.keys(messages.en).filter((id) => html.includes(`>${id}<`) || html.includes(`="${id}"`))).toEqual([]);
    });
}

/** The tags after arriving by a client navigation are the ones a direct visit gets. */
const expectHeadOfDirectVisit = async (page: Page, visitor: Page) => {
    await visitor.goto(page.url());
    const direct = await singleTags(visitor);
    for (const selector of SINGLE_TAGS) {
        expect(direct[selector as keyof typeof direct], selector).toHaveLength(1);
    }
    await expect.poll(() => singleTags(page)).toEqual(direct);
};

test('the head follows a client navigation', async ({ page, context }) => {
    const visitor = await context.newPage();

    await page.goto('/es');
    await page.getByTestId('settings').click();
    await expect(page).toHaveURL(/\/es\/settings$/);
    await expectHeadOfDirectVisit(page, visitor);

    await page.locator('img[src*="lang"]').click();
    await page.locator('#lang').selectOption('gl');
    await expect(page).toHaveURL(/\/gl\/settings$/);
    await expectHeadOfDirectVisit(page, visitor);

    await page.goBack();
    await expect(page).toHaveURL(/\/es\/settings$/);
    await expectHeadOfDirectVisit(page, visitor);
});

test('the head follows a tag', async ({ page, context }) => {
    const visitor = await context.newPage();

    await page.goto('/blog');
    await page.getByTestId('nav-list').nth(1).locator('a[title="node"]').click();
    await expect(page).toHaveURL(/\?tag=node$/);
    await expectHeadOfDirectVisit(page, visitor);
});
