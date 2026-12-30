import fs from 'fs';
import path from 'path';
import { nextLeak } from '../nextLeak';

const siteDir = path.join(process.cwd(), 'src/app/site/[lang]');
const peekDir = path.join(siteDir, '@peek/next-leak/(..)blog/nextjs');
const posts = Object.entries(nextLeak.post).map(([lang, { href }]) => ({ lang, href }));

describe('the pages that open as a sheet', () => {
    it('has a folder for the post of next-leak in each language, and no other', () => {
        const folders = fs.readdirSync(peekDir).map((slug) => `/blog/nextjs/${slug}`);

        expect(folders.toSorted((a, b) => a.localeCompare(b))).toEqual(
            posts.map(({ href }) => href).toSorted((a, b) => a.localeCompare(b)),
        );
    });

    it.each(posts)('shows the $lang post in its own folder', ({ lang, href }) => {
        const page = fs.readFileSync(path.join(peekDir, path.basename(href), 'page.tsx'), 'utf8');

        expect(page).toContain(`lang="${lang}" href={nextLeak.post.${lang}.href}`);
    });

    it('has a window for each of them, for who loads the address', () => {
        expect(fs.existsSync(path.join(siteDir, '@peek/(.)survey/page.tsx'))).toBe(true);
        expect(fs.existsSync(path.join(siteDir, '@survey/survey/page.tsx'))).toBe(true);
        expect(fs.existsSync(path.join(siteDir, '@blog/blog/(post)/[category]/[slug]/page.tsx'))).toBe(true);
    });
});
