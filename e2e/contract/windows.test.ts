import type { Page } from '@playwright/test';
import { apps, type AppId } from '../../src/constants/apps';
import { nextLeak } from '../../src/constants/nextLeak';
import { siteName } from '../../src/constants/site';
import en from '../../src/intl/messages/en';
import es from '../../src/intl/messages/es';
import { blockingViolations } from '../axe';
import {
    expect,
    expectSameDocument,
    frontWindow,
    sheetOf,
    test,
    waitForHydration,
    watchDocument,
    windowOf,
} from '../fixtures';
import { MOBILE_VIEWPORT } from '../visual/targets';
import { SINGLE_TAGS, singleTags } from './head';
import { PAGES } from './pages';

/** The desktop: which windows are open, which one is in front and what the address bar says about it. */

const dockItem = (page: Page, app: string) => page.getByTestId('dock').getByTestId(app);
const dockLink = (page: Page, app: string) => dockItem(page, app).getByRole('link');
const frontName = (page: Page) => page.locator('header [class*="route"]');

const visit = async (page: Page, path: string) => {
    await page.goto(path);
    await watchDocument(page);
};

/** The four places that say which app is in front. */
const expectFront = async (page: Page, app: AppId, path: string | RegExp) => {
    await expect(page).toHaveURL(path);
    await expect(frontWindow(page)).toHaveCount(1);
    await expect(frontWindow(page)).toHaveAttribute('data-app', app);
    await expect(frontName(page)).toHaveText(en[apps[app].nameId as keyof typeof en]);
};

const expectEmptyDesktop = async (page: Page, path: string) => {
    await expect(page).toHaveURL(path);
    await expect(page.getByTestId('dialog')).toHaveCount(0);
    await expect(frontName(page)).toHaveText(en['desktop.breadcrumb']);
    await expect(page).toHaveTitle(siteName);
};

/** Settings, Bitcoin and Terminal, from back to front. */
const openThree = async (page: Page) => {
    await visit(page, '/settings');
    await dockLink(page, 'bitcoin').click();
    await expectFront(page, 'bitcoin', '/bitcoin');
    await dockLink(page, 'terminal').click();
    await expectFront(page, 'terminal', '/comments');
};

/** The open windows from back to front, as they are painted. */
const stack = (page: Page) =>
    page.getByTestId('dialog').evaluateAll((windows) =>
        windows
            .filter((element) => getComputedStyle(element).visibility === 'visible')
            .sort((a, b) => Number(getComputedStyle(a).zIndex) - Number(getComputedStyle(b).zIndex))
            .map((element) => (element as HTMLElement).dataset['app']),
    );

const historyLength = (page: Page) => page.evaluate(() => window.history.length);

const countPageRequests = (page: Page) => {
    const requests: string[] = [];
    page.on('request', (request) => {
        if (new URL(request.url()).searchParams.has('_rsc')) requests.push(request.url());
    });
    return requests;
};

test.describe('The Dock', () => {
    test('opens an app over the others and gives it the focus', async ({ page }) => {
        await openThree(page);

        expect(await stack(page)).toEqual(['settings', 'bitcoin', 'terminal']);
        await expect(windowOf(page, 'terminal')).toBeFocused();
        await expect(dockLink(page, 'terminal')).toHaveAttribute('aria-current', 'page');
        await expect(dockLink(page, 'bitcoin')).not.toHaveAttribute('aria-current');
        await expect(dockLink(page, 'bitcoin')).toHaveAccessibleName('Bitcoin, running');
        await expectSameDocument(page);
    });

    test('raises a running app without asking for its page again', async ({ page }) => {
        await openThree(page);
        const requests = countPageRequests(page);
        await dockLink(page, 'bitcoin').click();

        await expectFront(page, 'bitcoin', '/bitcoin');
        expect(await stack(page)).toEqual(['settings', 'terminal', 'bitcoin']);
        expect(requests).toEqual([]);
        await expectSameDocument(page);
    });

    test('restores a minimised app', async ({ page }) => {
        await openThree(page);
        await windowOf(page, 'terminal').getByTestId('minimise').click();
        await expectFront(page, 'bitcoin', '/bitcoin');
        await expect(windowOf(page, 'terminal')).toBeHidden();
        await expect(dockLink(page, 'terminal')).toHaveAccessibleName(/, minimised$/);

        await dockLink(page, 'terminal').click();

        await expectFront(page, 'terminal', '/comments');
        await expect(windowOf(page, 'terminal')).toBeVisible();
        // Where it was when the window went away.
        await expect(windowOf(page, 'terminal').getByTestId('minimise')).toBeFocused();
        await expectSameDocument(page);
    });

    test('minimises the app in front, and brings it back', async ({ page }) => {
        await openThree(page);
        await dockLink(page, 'terminal').click();

        await expectFront(page, 'bitcoin', '/bitcoin');
        await expect(windowOf(page, 'terminal')).toBeHidden();

        await dockLink(page, 'terminal').click();
        await expectFront(page, 'terminal', '/comments');
        await expectSameDocument(page);
    });

    test('minimises the last window, and brings it back', async ({ page }) => {
        await visit(page, '/settings');
        await dockLink(page, 'settings').click();

        await expect(windowOf(page, 'settings')).toBeHidden();
        await expect(page).toHaveURL('/settings');

        await dockLink(page, 'settings').click();
        await expectFront(page, 'settings', '/settings');
        await expect(windowOf(page, 'settings')).toBeVisible();
        await expectSameDocument(page);
    });
});

test('a press on a window behind raises it, and does not reach its controls', async ({ page }) => {
    await visit(page, '/settings');
    await dockLink(page, 'bitcoin').click();
    await expectFront(page, 'bitcoin', '/bitcoin');
    await dockLink(page, 'settings').click();
    await expectFront(page, 'settings', '/settings');

    const close = await windowOf(page, 'bitcoin').getByTestId('close').boundingBox();
    if (!close) throw new Error('Bitcoin has no close button');
    await page.mouse.click(close.x + close.width / 2, close.y + close.height / 2);

    await expectFront(page, 'bitcoin', '/bitcoin');
    await expect(windowOf(page, 'bitcoin')).toHaveAttribute('data-state', 'open');
    expect(await stack(page)).toEqual(['settings', 'bitcoin']);
    await expectSameDocument(page);
});

test('the link of the open page leaves every window where it was', async ({ page }) => {
    await visit(page, '/settings');
    await dockLink(page, 'legal').click();
    await expectFront(page, 'legal', '/legal/cookies-policy');
    const entries = await historyLength(page);
    await windowOf(page, 'legal').locator('nav a[aria-current="page"]').click();

    await expectFront(page, 'legal', '/legal/cookies-policy');
    expect(await stack(page)).toEqual(['settings', 'legal']);
    expect(await historyLength(page)).toBe(entries);
    await expectSameDocument(page);
});

test.describe('Closing', () => {
    test('with others open gives the front to the next one', async ({ page }) => {
        await openThree(page);
        await windowOf(page, 'terminal').getByTestId('close').click();

        await expectFront(page, 'bitcoin', '/bitcoin');
        await expect(windowOf(page, 'terminal')).toHaveCount(0);
        await expect(dockItem(page, 'terminal')).not.toHaveClass(/running/);
        await expect(windowOf(page, 'bitcoin')).toBeFocused();
        await expectSameDocument(page);
    });

    test('the last one leaves the empty desktop at the home', async ({ page }) => {
        await visit(page, '/settings');
        await windowOf(page, 'settings').getByTestId('close').click();

        await expectEmptyDesktop(page, '/');
        await expect(dockLink(page, 'settings')).toBeFocused();

        // The home opens there, with its URL already in the address bar.
        await dockLink(page, 'home').click();
        await expectFront(page, 'home', '/');
        await expectSameDocument(page);
    });

    test('the home as the last one adds nothing to the history', async ({ page }) => {
        await visit(page, '/');
        const entries = await historyLength(page);
        await windowOf(page, 'home').getByTestId('close').click();

        await expectEmptyDesktop(page, '/');
        expect(await historyLength(page)).toBe(entries);
        await expect(dockLink(page, 'home')).toBeFocused();
    });

    test('a page of another language ends at the home of that language', async ({ page }) => {
        await visit(page, '/es/bitcoin');
        await windowOf(page, 'bitcoin').getByTestId('close').click();

        await expect(page).toHaveURL('/es');
        await expectEmptyDesktop(page, '/es');
        await expectSameDocument(page);
    });

    test('takes a control and not Escape', async ({ page }) => {
        await openThree(page);
        await page.keyboard.press('Escape');

        await expectFront(page, 'terminal', '/comments');
        expect(await stack(page)).toEqual(['settings', 'bitcoin', 'terminal']);
    });
});

test('minimising the last window keeps the address', async ({ page }) => {
    await visit(page, '/settings');
    await windowOf(page, 'settings').getByTestId('minimise').click();

    await expect(windowOf(page, 'settings')).toBeHidden();
    await expect(page).toHaveURL('/settings');
    await expect(frontName(page)).toHaveText(en['desktop.breadcrumb']);
    await expect(dockLink(page, 'settings')).toBeFocused();

    await dockLink(page, 'settings').click();
    await expect(windowOf(page, 'settings')).toBeVisible();
    await expectFront(page, 'settings', '/settings');
    await expectSameDocument(page);
});

test('the green button fills the desktop and gives the size back', async ({ page }) => {
    await visit(page, '/bitcoin');
    const bitcoin = windowOf(page, 'bitcoin');
    const before = await bitcoin.boundingBox();
    expect(before?.width).toBe(1080);
    await bitcoin.getByRole('button', { name: en['controls.maximise'] }).click();
    await expect.poll(async () => (await bitcoin.boundingBox())?.width).toBe(1280);

    await bitcoin.getByRole('button', { name: en['controls.restore'] }).click();
    await expect.poll(() => bitcoin.boundingBox()).toEqual(before);
});

test.describe('Moving', () => {
    const placeOf = async (page: Page, app: string) => {
        const box = await windowOf(page, app).boundingBox();
        if (!box) throw new Error(`${app} is not on screen`);
        return box;
    };

    /** Takes the title bar next to the controls, and leaves it at a point of the screen. */
    const drag = async (page: Page, app: string, x: number, y: number) => {
        const { x: left, y: top } = await placeOf(page, app);
        await page.mouse.move(left + 85, top + 8);
        await page.mouse.down();
        await page.mouse.move(x, y, { steps: 8 });
        await page.mouse.up();
    };

    test('the title bar takes the window with it', async ({ page }) => {
        await visit(page, '/settings');
        const { x, y } = await placeOf(page, 'settings');
        await drag(page, 'settings', x + 85 + 120, y + 8 + 60);

        expect(await placeOf(page, 'settings')).toMatchObject({ x: x + 120, y: y + 60 });
        // It is there again after some time behind another window.
        await dockLink(page, 'terminal').click();
        await expectFront(page, 'terminal', '/comments');
        await dockLink(page, 'settings').click();
        await expectFront(page, 'settings', '/settings');
        expect(await placeOf(page, 'settings')).toMatchObject({ x: x + 120, y: y + 60 });
    });

    test('no edge of the screen hides the title bar', async ({ page }) => {
        await visit(page, '/settings');
        for (const [toX, toY] of [
            [0, 400],
            [1279, 400],
            [640, 0],
            [640, 719],
        ] as const) {
            await drag(page, 'settings', toX, toY);
            const { x, y, width } = await placeOf(page, 'settings');
            expect(x + width).toBeGreaterThanOrEqual(80);
            expect(x).toBeLessThanOrEqual(1280 - 80);
            expect(y).toBeGreaterThanOrEqual(24);
            expect(y).toBeLessThanOrEqual(720 - 84);
        }

        await page.setViewportSize({ width: 900, height: 500 });
        const { x, y } = await placeOf(page, 'settings');
        expect(x).toBeLessThanOrEqual(900 - 80);
        expect(y).toBeLessThanOrEqual(500 - 84);
    });

    test('the arrow keys move the window that has the focus', async ({ page }) => {
        await visit(page, '/');
        await dockLink(page, 'settings').press('Enter');
        await expect(windowOf(page, 'settings')).toBeFocused();
        await expect.poll(async () => (await placeOf(page, 'settings')).width).toBe(670);
        const { x, y } = await placeOf(page, 'settings');
        await page.keyboard.press('ArrowRight');
        await page.keyboard.press('ArrowUp');

        expect(await placeOf(page, 'settings')).toMatchObject({ x: x + 24, y: y - 24 });
    });
});

test.describe('With reduced motion', () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' } });

    test('a window opens and closes in its place', async ({ page }) => {
        await visit(page, '/settings');
        const boxes = () =>
            page.evaluate(() =>
                (window as Window & { boxes?: string[] }).boxes?.filter((size, i, all) => all.indexOf(size) === i),
            );
        await page.evaluate(() => {
            const seen: string[] = [];
            Object.assign(window, { boxes: seen });
            const read = () => {
                const box = document.querySelector('[data-app="terminal"][role="dialog"]')?.getBoundingClientRect();
                if (box) seen.push([box.x, box.y, box.width, box.height].join());
                requestAnimationFrame(read);
            };
            read();
        });
        await dockLink(page, 'terminal').click();
        await expectFront(page, 'terminal', '/comments');
        await windowOf(page, 'terminal').getByTestId('minimise').click();
        await expect(windowOf(page, 'terminal')).toBeHidden();
        await dockLink(page, 'terminal').click();
        await windowOf(page, 'terminal').getByTestId('close').click();
        await expect(windowOf(page, 'terminal')).toHaveCount(0);

        expect(await boxes()).toHaveLength(1);
    });
});

test.describe('The history', () => {
    test('Back and Forward bring back the windows of each entry', async ({ page }) => {
        await openThree(page);
        await windowOf(page, 'terminal').getByTestId('close').click();
        await expectFront(page, 'bitcoin', '/bitcoin');
        await expect(windowOf(page, 'terminal')).toHaveCount(0);

        await page.goBack();
        await expectFront(page, 'terminal', '/comments');
        expect(await stack(page)).toEqual(['settings', 'bitcoin', 'terminal']);

        await page.goBack();
        await expectFront(page, 'bitcoin', '/bitcoin');
        expect(await stack(page)).toEqual(['settings', 'bitcoin']);

        await page.goForward();
        await expectFront(page, 'terminal', '/comments');
        expect(await stack(page)).toEqual(['settings', 'bitcoin', 'terminal']);
        await expectSameDocument(page);
    });

    test('Back right after closing a window still brings it back', async ({ page }) => {
        await openThree(page);
        // In the same change of the page that takes the window out, sooner than a click can be.
        await page.evaluate(() => {
            const observer = new MutationObserver(() => {
                const isClosed = !document.querySelector('[data-testid=dialog][data-app=terminal]');
                if (window.location.pathname !== '/bitcoin' || !isClosed) return;
                observer.disconnect();
                window.history.back();
            });
            observer.observe(document.body, { subtree: true, childList: true, attributes: true });
        });
        await windowOf(page, 'terminal').getByTestId('close').click();

        await expectFront(page, 'terminal', '/comments');
        expect(await stack(page)).toEqual(['settings', 'bitcoin', 'terminal']);
    });

    test('a reload keeps the window of the address only', async ({ page }) => {
        await openThree(page);
        await page.reload();
        await waitForHydration(page);

        await expectFront(page, 'terminal', '/comments');
        expect(await stack(page)).toEqual(['terminal']);
    });

    test('another language keeps the windows behind, and Back returns to the first one', async ({ page }) => {
        await visit(page, '/blog/nextjs/dark-theme');
        await dockLink(page, 'bitcoin').click();
        await expectFront(page, 'bitcoin', '/bitcoin');
        await dockLink(page, 'terminal').click();
        await expectFront(page, 'terminal', '/comments');
        await windowOf(page, 'terminal').getByTestId('minimise').click();
        await expectFront(page, 'bitcoin', '/bitcoin');
        await windowOf(page, 'bitcoin').focus();
        await page.keyboard.press('ArrowDown');
        await dockLink(page, 'settings').click();
        await expectFront(page, 'settings', '/settings');
        const places = () =>
            Promise.all(['blog', 'bitcoin', 'settings'].map((app) => windowOf(page, app).boundingBox()));
        await page.locator('img[src*="lang"]').click();
        const before = { entries: await historyLength(page), places: await places(), stack: await stack(page) };

        await page.locator('#lang').selectOption('es');

        await expect(page).toHaveURL('/es/settings');
        await expect(frontName(page)).toHaveText(es['settings.breadcrumb']);
        expect(await stack(page)).toEqual(before.stack);
        expect(await places()).toEqual(before.places);
        expect(await historyLength(page)).toBe(before.entries + 1);
        await expect(windowOf(page, 'terminal')).toHaveAttribute('data-state', 'minimised');
        await expect(windowOf(page, 'blog').locator('article')).toContainText('tema oscuro');
        await expect(windowOf(page, 'bitcoin')).toContainText('Técnico');

        await dockLink(page, 'blog').click();
        await expectSameDocument(page);
        await expect(page).toHaveURL('/es/blog/nextjs/tema-oscuro');
        await page.goBack();
        await expect(page).toHaveURL('/es/settings');

        await page.goBack();
        await expectFront(page, 'settings', '/settings');
        await expect.poll(() => stack(page)).toEqual(before.stack);
        await dockLink(page, 'bitcoin').click();
        await expectFront(page, 'bitcoin', '/bitcoin');
        await expectSameDocument(page);
    });

    test('a slow page does not keep the language waiting, and only its window closes', async ({ page }) => {
        await visit(page, '/bitcoin');
        await dockLink(page, 'terminal').click();
        await expectFront(page, 'terminal', '/comments');
        await dockLink(page, 'settings').click();
        await expectFront(page, 'settings', '/settings');
        const entries = await historyLength(page);
        await page.locator('img[src*="lang"]').click();
        await page.route('**/es/bitcoin?**', () => undefined);
        await page.locator('#lang').selectOption('es');

        await expect(page).toHaveURL('/es/settings');
        await expect(frontName(page)).toHaveText(es['settings.breadcrumb']);
        expect(await stack(page)).toEqual(['terminal', 'settings']);
        expect(await historyLength(page)).toBe(entries + 1);
    });

    test('the article of next-leak goes along with every change', async ({ page }) => {
        await visit(page, nextLeak.post.en.href);
        await dockLink(page, 'settings').click();
        await expectFront(page, 'settings', '/settings');
        await page.locator('img[src*="lang"]').click();
        for (const lang of ['es', 'en', 'gl', 'en', 'es']) {
            await page.locator('#lang').selectOption(lang);
            await expect(page).toHaveURL(lang === 'en' ? '/settings' : `/${lang}/settings`);
            await expect.poll(() => stack(page)).toEqual(['blog', 'settings']);
        }
    });

    test('the languages of the home keep Notes behind, also back in the first one', async ({ page }) => {
        await visit(page, '/');
        await dockLink(page, 'blog').click();
        await expect(windowOf(page, 'blog')).toHaveAttribute('data-front', 'true');
        await dockLink(page, 'home').click();
        await expectFront(page, 'home', '/');
        for (const [name, path] of [
            ['Español', '/es'],
            ['Galego', '/gl'],
            ['English', '/'],
        ] as const) {
            await windowOf(page, 'home').getByRole('link', { name, exact: true }).click();
            await expect(page).toHaveURL(path);
            await expect.poll(() => stack(page)).toEqual(['blog', 'home']);
        }
    });

    test('what the visitor opens while the language arrives wins', async ({ page }) => {
        await visit(page, '/bitcoin');
        await dockLink(page, 'settings').click();
        await expectFront(page, 'settings', '/settings');
        await page.locator('img[src*="lang"]').click();
        await page.route('**/es/**_rsc=**', async (route) => {
            await new Promise((resolve) => setTimeout(resolve, 1000));
            await route.continue();
        });
        const late = page.waitForResponse(/\/es\/settings\?_rsc=/);
        await page.locator('#lang').selectOption('es');
        await dockLink(page, 'legal').click();

        await expectFront(page, 'legal', /:\d+\/legal\//);
        await (await late).finished();
        await expectFront(page, 'legal', /:\d+\/legal\//);
        await dockLink(page, 'settings').click();
        await expect(page.locator('#lang')).toHaveValue('en');
    });

    test('Back to a signal of Bitcoin shows that signal', async ({ page }) => {
        await visit(page, '/bitcoin');
        await windowOf(page, 'bitcoin').getByRole('link', { name: 'Technical' }).click();
        await expect(page).toHaveURL('/bitcoin#technical');
        const panel = page.locator('#panel-technical');
        await expect(panel).toBeVisible();

        await dockLink(page, 'settings').click();
        await expectFront(page, 'settings', '/settings');
        await expect(panel).toBeVisible();

        await page.goBack();
        await expectFront(page, 'bitcoin', '/bitcoin#technical');
        await expect(panel).toBeVisible();
        expect(await stack(page)).toEqual(['bitcoin']);
        await expectSameDocument(page);
    });
});

test('a window keeps what the reader left in it while it is behind or minimised', async ({ page }) => {
    await visit(page, '/blog/nextjs/dark-theme');
    const article = page.locator('[class*="blog_body"]');
    await expect(page.locator('[class*="blog_mdx"]').getByTestId('loading')).toHaveCount(0);
    await article.evaluate((element) => element.scrollTo(0, 300));

    await page.getByRole('button', { name: 'Tools' }).click();
    await page.getByTestId('tools-next-leak').getByRole('link').click();
    await expectFront(page, 'nextLeak', '/next-leak');
    await windowOf(page, 'nextLeak').getByRole('tab', { name: 'Verified' }).click();
    const panel = windowOf(page, 'nextLeak').getByRole('tabpanel');
    await panel.evaluate((element) => element.scrollTo(0, 120));
    const scrolled = await panel.evaluate((element) => element.scrollTop);
    expect(scrolled).toBeGreaterThan(0);

    await dockLink(page, 'settings').click();
    await expectFront(page, 'settings', '/settings');
    await page.locator('img[src*="lang"]').click();
    await expect(page.locator('#lang')).toBeVisible();

    await dockLink(page, 'blog').click();
    await expectFront(page, 'blog', '/blog/nextjs/dark-theme');
    expect(await article.evaluate((element) => element.scrollTop)).toBe(300);

    await page.getByRole('button', { name: 'Tools' }).click();
    await page.getByTestId('tools-next-leak').getByRole('link').click();
    await expectFront(page, 'nextLeak', '/next-leak');
    await windowOf(page, 'nextLeak').getByTestId('minimise').click();
    await expect(windowOf(page, 'nextLeak')).toBeHidden();
    await page.getByRole('button', { name: 'Tools' }).click();
    await page.getByTestId('tools-next-leak').getByRole('link').click();
    await expect(windowOf(page, 'nextLeak').getByRole('tab', { name: 'Verified' })).toHaveAttribute(
        'aria-selected',
        'true',
    );
    expect(await panel.evaluate((element) => element.scrollTop)).toBe(scrolled);

    await dockLink(page, 'settings').click();
    await expect(page.locator('#lang')).toBeVisible();
    await expectSameDocument(page);
});

test('what overflows a window does not make the page bigger', async ({ page }) => {
    await visit(page, '/survey');

    // The confetti is as big as the screen.
    await expect(windowOf(page, 'survey').locator('canvas')).toBeAttached();
    const size = await page.evaluate(() => {
        const { scrollWidth, scrollHeight, clientWidth, clientHeight } = document.documentElement;
        return { wide: scrollWidth - clientWidth, tall: scrollHeight - clientHeight };
    });
    expect(size).toEqual({ wide: 0, tall: 0 });
});

test('the wheel scrolls the window under the pointer, also behind another', async ({ page }) => {
    await visit(page, '/legal/cookies-policy');
    await dockLink(page, 'settings').click();
    await expectFront(page, 'settings', '/settings');

    const legal = await windowOf(page, 'legal').boundingBox();
    const settings = await windowOf(page, 'settings').boundingBox();
    if (!legal || !settings) throw new Error('A window has no box');
    const free = settings.x + settings.width;
    await page.mouse.move((free + legal.x + legal.width) / 2, legal.y + legal.height / 2);
    const furthest = () =>
        windowOf(page, 'legal').evaluate((node) =>
            Math.max(...[...node.querySelectorAll('*')].map(({ scrollTop }) => scrollTop)),
        );
    expect(await furthest()).toBe(0);
    await page.mouse.wheel(0, 200);

    await expect.poll(furthest).toBe(200);
    await expectFront(page, 'settings', '/settings');
});

test('no window covers another in a small laptop', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 700 });
    await visit(page, '/legal/cookies-policy');
    for (const tool of ['next-leak', 'next-coverage']) {
        await page.getByRole('button', { name: /Tools/ }).click();
        await page.getByTestId(`tools-${tool}`).getByRole('link').click();
        await expect(page).toHaveURL(`/${tool}`);
    }

    const places = await page
        .getByTestId('dialog')
        .evaluateAll((nodes) =>
            nodes.map((node) => [(node as HTMLElement).offsetLeft, (node as HTMLElement).offsetTop]),
        );
    expect(places).toHaveLength(3);
    expect(new Set(places.map(([left]) => left)).size).toBe(3);
    expect(new Set(places.map(([, top]) => top)).size).toBe(3);
});

test('Notes goes under the Dock, and its last line can still be read', async ({ page }) => {
    await visit(page, '/blog/nextjs/dark-theme');
    const dock = await page.getByTestId('dock').boundingBox();
    const notes = await windowOf(page, 'blog').boundingBox();
    if (!dock || !notes) throw new Error('Something has no box');
    expect(notes.y + notes.height).toBeGreaterThan(dock.y + 40);

    const article = page.locator('[class*="blog_body"]');
    const end = () =>
        article.evaluate((element) => {
            element.scrollTo(0, element.scrollHeight);
            return element.querySelector('[class*="blog_mdx"]')?.getBoundingClientRect().bottom;
        });
    await expect.poll(end).toBeLessThan(dock.y);
});

test('a zoomed window hides the Dock, and the bottom of the screen or the keyboard bring it back', async ({ page }) => {
    await visit(page, '/legal/cookies-policy');
    const { width, height } = page.viewportSize()!;
    const dock = page.getByTestId('dock');
    await windowOf(page, 'legal').getByTestId('maximise').click();
    await expect(dock).not.toBeInViewport();
    expect(await windowOf(page, 'legal').evaluate((node) => (node as HTMLElement).offsetHeight)).toBe(height - 24);

    await page.mouse.move(40, height - 2);
    await expect(dock).toBeInViewport({ ratio: 0.9 });
    await page.mouse.move(width / 2, height / 2);
    await expect(dock).not.toBeInViewport();

    await page.keyboard.press('Tab');
    await dockLink(page, 'settings').focus();
    await expect(dock).toBeInViewport({ ratio: 0.9 });
    await page.keyboard.press('Enter');
    await expectFront(page, 'settings', '/settings');
    await expect(dock).toBeInViewport({ ratio: 0.9 });
    await dockLink(page, 'legal').click();
    await expectFront(page, 'legal', '/legal/cookies-policy');
    await page.mouse.move(width / 2, height / 2);
    await expect(dock).not.toBeInViewport();
});

test('the Terminal says its size', async ({ page }) => {
    await visit(page, '/');
    await dockLink(page, 'terminal').click();
    await expectFront(page, 'terminal', '/comments');
    const terminal = windowOf(page, 'terminal');
    const size = () => terminal.evaluate(({ clientWidth, clientHeight }) => `${clientWidth}x${clientHeight}`);
    await expect(terminal.getByTestId('dialog-header')).toContainText(`bash - ${await size()}`);

    // The window gets narrower with the browser.
    await page.setViewportSize(MOBILE_VIEWPORT);
    await expect.poll(size).toMatch(/^355x/);
    await expect(terminal.getByTestId('dialog-header')).toContainText(`bash - ${await size()}`);
});

test.describe('The sheet', () => {
    const POSTS = Object.entries(nextLeak.post).map(([lang, { href }]) => ({
        lang,
        href: lang === 'en' ? href : `/${lang}${href}`,
    }));

    const openPost = async (page: Page, { lang, href }: (typeof POSTS)[number]) => {
        await visit(page, lang === 'en' ? '/next-leak' : `/${lang}/next-leak`);
        const link = windowOf(page, 'nextLeak').locator(`a[href="${href}"]`).first();
        const section = link.locator('xpath=ancestor::*[@role="tabpanel"]');
        const tab = String(await section.getAttribute('aria-labelledby'));
        await page.locator(`[id="${tab}"]`).click();
        await link.click();
        await expect(page).toHaveURL(href);
        await expect(sheetOf(page)).toBeVisible();
        return link;
    };

    for (const post of POSTS) {
        test(`shows the post of next-leak over it in ${post.lang}, and Escape goes back`, async ({ page }) => {
            const link = await openPost(page, post);
            await expect(frontWindow(page)).toHaveCount(0);
            await expect(windowOf(page, 'nextLeak')).toBeVisible();
            await expect(sheetOf(page).getByRole('heading', { level: 1 })).toBeVisible();

            await page.keyboard.press('Escape');

            await expect(sheetOf(page)).toHaveCount(0);
            await expect(page).toHaveURL(/\/next-leak$/);
            await expect(frontWindow(page)).toHaveAttribute('data-app', 'nextLeak');
            await expect(link).toBeFocused();
            await expectSameDocument(page);
        });
    }

    test('has the head of its own page, and a reload gives the window', async ({ page }) => {
        await openPost(page, POSTS[0]!);
        const inSheet = await singleTags(page);
        for (const selector of SINGLE_TAGS) expect(inSheet[selector as keyof typeof inSheet], selector).toHaveLength(1);

        await page.reload();
        await waitForHydration(page);

        await expect(sheetOf(page)).toHaveCount(0);
        await expectFront(page, 'blog', POSTS[0]!.href);
        expect(await singleTags(page)).toEqual(inSheet);
    });

    test('goes away when the Dock opens another app', async ({ page }) => {
        await openPost(page, POSTS[0]!);
        await dockLink(page, 'settings').click();

        await expectFront(page, 'settings', '/settings');
        await expect(sheetOf(page)).toHaveCount(0);
        expect(await stack(page)).toEqual(['nextLeak', 'settings']);

        await page.goBack();
        await expect(sheetOf(page)).toBeVisible();
        await expectSameDocument(page);
    });

    test('shows the survey over the post that links it, and its button goes back', async ({ page }) => {
        await visit(page, '/blog/react/filter-for-positions');
        const link = windowOf(page, 'blog').locator('a[href*="/survey"]').last();
        await link.click();
        await expect(page).toHaveURL(/\/survey/);
        await expect(sheetOf(page).getByTestId('question-block')).toBeVisible();
        await expect(windowOf(page, 'blog')).toBeVisible();

        await sheetOf(page).getByTestId('close').click();

        await expect(sheetOf(page)).toHaveCount(0);
        await expectFront(page, 'blog', '/blog/react/filter-for-positions');
        await expect(link).toBeFocused();
        await expectSameDocument(page);
    });

    test('has no accessibility violations', async ({ page }) => {
        await openPost(page, POSTS[0]!);
        expect(await blockingViolations(page)).toEqual([]);
    });
});

test.describe('With its code blocked', () => {
    const CODE = '**/_next/static/chunks/**';

    test('one window says so and the others still work', async ({ page }) => {
        await visit(page, '/settings');
        await page.route(CODE, (route) => route.abort());
        await dockLink(page, 'legal').click();

        const notice = page.getByRole('alert').filter({ hasText: en['window.error.message'] });
        await expect(notice).toBeVisible();
        await expect(page).toHaveURL('/legal/cookies-policy');
        await dockLink(page, 'settings').click();
        await expectFront(page, 'settings', '/settings');
        await page.locator('img[src*="lang"]').click();
        await expect(page.locator('#lang')).toBeVisible();
        await expectSameDocument(page);

        await page.unroute(CODE);
        await dockLink(page, 'legal').click();
        await expect(notice).toBeVisible();
        await notice.getByRole('button', { name: en['window.error.reload'] }).click();
        await expect(windowOf(page, 'legal').getByRole('heading', { level: 1 })).toBeVisible();
        await expectFront(page, 'legal', '/legal/cookies-policy');
    });

    test('a sheet says so over the windows, and Back takes it away', async ({ page }) => {
        await page.goto('/blog/react/filter-for-positions');
        await dockLink(page, 'settings').click();
        await expectFront(page, 'settings', '/settings');
        await dockLink(page, 'blog').click();
        await expectFront(page, 'blog', '/blog/react/filter-for-positions');
        await page.route(CODE, (route) => route.abort());
        await windowOf(page, 'blog').locator('a[href*="/survey"]').last().click();

        await expect(sheetOf(page).getByRole('alert')).toContainText(en['window.error.message']);
        await expect(sheetOf(page).getByRole('button', { name: en['window.error.reload'] })).toBeVisible();
        expect(await stack(page)).toEqual(['settings', 'blog']);

        await page.goBack();
        await expect(sheetOf(page)).toHaveCount(0);
        await expectFront(page, 'blog', '/blog/react/filter-for-positions');
    });
});

test('three windows have one title, description, canonical and robots between them', async ({ page, context }) => {
    await openThree(page);
    const visitor = await context.newPage();
    await visitor.goto('/comments');
    const direct = await singleTags(visitor);
    for (const selector of SINGLE_TAGS) expect(direct[selector as keyof typeof direct], selector).toHaveLength(1);

    await expect.poll(() => singleTags(page)).toEqual(direct);
    await expect(page.locator('h1.visuallyHidden')).toHaveCount(1);
});

test.describe('Accessibility', () => {
    for (const colorScheme of ['light', 'dark'] as const) {
        test.describe(colorScheme, () => {
            test.use({ colorScheme });

            test('three windows have no violations', async ({ page }) => {
                await openThree(page);
                expect(await blockingViolations(page)).toEqual([]);
            });

            test('the empty desktop has none', async ({ page }) => {
                await visit(page, '/');
                await windowOf(page, 'home').getByTestId('close').click();
                await expectEmptyDesktop(page, '/');
                expect(await blockingViolations(page)).toEqual([]);
            });
        });
    }

    test('Tab never enters a window behind', async ({ page }) => {
        await openThree(page);
        const seen: (string | undefined)[] = [];
        for (let press = 0; press < 40; press += 1) {
            await page.keyboard.press('Tab');
            seen.push(
                await page.evaluate(
                    () => document.activeElement?.closest<HTMLElement>('[data-testid="dialog"]')?.dataset['app'],
                ),
            );
        }
        expect([...new Set(seen.filter(Boolean))]).toEqual(['terminal']);
    });
});

test.describe('On a phone', () => {
    test.use({ viewport: MOBILE_VIEWPORT, hasTouch: true });

    test('one window at a time, and Back returns to the one before', async ({ page }) => {
        await visit(page, '/');
        for (const [app, path] of [
            ['bitcoin', '/bitcoin'],
            ['settings', '/settings'],
        ] as const) {
            await dockLink(page, app).tap();
            await expectFront(page, app, path);
            await expect.poll(() => stack(page)).toEqual([app]);
        }

        await page.goBack();
        await expectFront(page, 'bitcoin', '/bitcoin');
        await expect(windowOf(page, 'bitcoin')).toBeVisible();

        // Its own icon does not leave the screen empty.
        await dockLink(page, 'bitcoin').tap();
        await expect(windowOf(page, 'bitcoin')).toBeVisible();
        expect(await stack(page)).toEqual(['bitcoin']);
        await expectSameDocument(page);
    });
});

/** Next hides what is under a `loading.tsx` until a script shows it, also in the HTML of a direct visit. */
for (const { name, path } of PAGES) {
    test(`${name} shows its content without a script`, async ({ request }) => {
        expect(await (await request.get(path)).text()).not.toMatch(/<div hidden="" id="S:/);
    });
}
