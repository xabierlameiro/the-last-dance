import { INDEXABLE_PAGES, UNLISTED_PAGES } from '../../../src/constants/pages';
import { renderSitemap, type SitemapPost } from '../lib';

const POSTS: SitemapPost[] = [
    { locale: 'en', category: 'Nextjs', slug: 'a-post', lastmod: '2026-01-05' },
    { locale: 'es', category: 'Nextjs', slug: 'una-entrada' },
    { locale: 'gl', category: 'React', slug: 'os-meus-compoñentes' },
];

const locsOf = (xml: string) => [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map(([, loc]) => loc);

describe('renderSitemap', () => {
    it('lists every indexable page in the three languages, wherever its file lives', () => {
        const locs = locsOf(renderSitemap([], []));

        expect(locs).toHaveLength(INDEXABLE_PAGES.length * 3);
        expect(locs).toEqual(
            expect.arrayContaining([
                'https://xabierlameiro.com',
                'https://xabierlameiro.com/es',
                'https://xabierlameiro.com/next-leak',
                'https://xabierlameiro.com/gl/next-leak',
            ])
        );
    });

    it('leaves out the pages that ask not to be indexed', () => {
        const xml = renderSitemap(POSTS, []);

        for (const page of UNLISTED_PAGES) expect(xml).not.toContain(`${page}<`);
    });

    it('submits a post under its own language only', () => {
        const posts = locsOf(renderSitemap(POSTS, [])).filter((loc) => loc?.includes('/blog/'));

        expect(posts).toEqual([
            'https://xabierlameiro.com/blog/nextjs/a-post',
            'https://xabierlameiro.com/es/blog/nextjs/una-entrada',
            'https://xabierlameiro.com/gl/blog/react/os-meus-compo%C3%B1entes',
        ]);
    });

    // A `lastmod` for a post with no date would be made up.
    it('writes lastmod only for the posts that have a date', () => {
        expect(renderSitemap(POSTS, []).match(/<lastmod>.*<\/lastmod>/g)).toEqual(['<lastmod>2026-01-05</lastmod>']);
    });

    it('lists a legal document in the three languages', () => {
        const legal = locsOf(renderSitemap([], ['a-document'])).filter((loc) => loc?.includes('/legal/'));

        expect(legal).toEqual([
            'https://xabierlameiro.com/legal/a-document',
            'https://xabierlameiro.com/es/legal/a-document',
            'https://xabierlameiro.com/gl/legal/a-document',
        ]);
    });
});
