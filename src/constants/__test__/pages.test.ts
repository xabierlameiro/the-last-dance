import fs from 'fs';
import path from 'path';
import { INDEXABLE_PAGES, UNLISTED_PAGES } from '../pages';

const pagesDir = path.join(process.cwd(), 'src/app/site/[lang]');
const viewsDir = path.join(process.cwd(), 'src/views');
// Next keeps the names of the error pages for itself, and both draw the same view.
const ERROR_PAGES: Record<string, string> = { 'not-found-page': '404', 'server-error': '500' };

// Each app is in a slot, and "peek" shows pages of others.
const slots = fs.readdirSync(pagesDir).filter((name) => name.startsWith('@') && name !== '@peek');

// A folder without a page of its own holds a dynamic route, and the blog only redirects. A group or a catch-all
// has no name of its own either.
const topLevelPages = ['', ...slots].flatMap((slot) =>
    fs
        .readdirSync(path.join(pagesDir, slot))
        .filter((name) => /^\w/.test(name) && name !== 'blog')
        .filter((name) => fs.existsSync(path.join(pagesDir, slot, name, 'page.tsx')))
        .map((name) => `/${ERROR_PAGES[name] ?? name}`),
);

const viewOf = (page: string) => (Object.values(ERROR_PAGES).includes(page.slice(1)) ? 'error' : page.slice(1));

describe('the list of pages', () => {
    it('decides for every page whether it is indexable', () => {
        const listed = [...INDEXABLE_PAGES, ...UNLISTED_PAGES].sort((a, b) => a.localeCompare(b));

        expect(['/', ...topLevelPages].sort((a, b) => a.localeCompare(b))).toEqual(listed);
    });

    it.each(UNLISTED_PAGES)('%s asks not to be indexed', (page) => {
        expect(fs.readFileSync(path.join(viewsDir, `${viewOf(page)}.tsx`), 'utf8')).toMatch(/noindex: true/);
    });
});
