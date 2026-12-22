import fs from 'fs';
import path from 'path';
import { INDEXABLE_PAGES, UNLISTED_PAGES } from '../pages';

const pagesDir = path.join(process.cwd(), 'src/pages');
// `_app` and `_document` are not pages, and a directory is a dynamic route with its own source of URLs.
const topLevelPages = fs
    .readdirSync(pagesDir)
    .filter((file) => file.endsWith('.tsx') && !file.startsWith('_'))
    .map((file) => `/${file.replace('.tsx', '')}`.replace('/index', '/'));

describe('the list of pages', () => {
    it('decides for every page whether it is indexable', () => {
        const listed = [...INDEXABLE_PAGES, ...UNLISTED_PAGES].sort((a, b) => a.localeCompare(b));

        expect(topLevelPages.sort((a, b) => a.localeCompare(b))).toEqual(listed);
    });

    it.each(UNLISTED_PAGES)('%s asks not to be indexed', (page) => {
        expect(fs.readFileSync(path.join(pagesDir, `${page}.tsx`), 'utf8')).toMatch(/noindex: true/);
    });
});
