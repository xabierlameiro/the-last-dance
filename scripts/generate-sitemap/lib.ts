import { INDEXABLE_PAGES } from '../../src/constants/pages.ts';
import { defaultLocale, siteUrl } from '../../src/constants/site.ts';

export const LOCALES = ['en', 'es', 'gl'];

export type SitemapPost = {
    locale: string;
    category: string;
    slug: string;
    /** The day the content changed for real, or the day it was published. */
    lastmod?: string;
};

const localeBase = (locale: string): string => (locale === defaultLocale ? siteUrl : `${siteUrl}/${locale}`);

// The protocol wants <loc> escaped, and a Galician slug can carry an `ñ`. Slugs never carry `%`, so
// `encodeURI` cannot encode twice.
const urlEntry = (url: string, lastmod?: string): string =>
    [
        '  <url>',
        `    <loc>${encodeURI(url)}</loc>`,
        ...(lastmod ? [`    <lastmod>${lastmod}</lastmod>`] : []),
        '  </url>',
    ].join('\n');

/**
 * @description The sitemap: the indexable pages and legal documents in every language, and each post in
 * its own. Pages carry no `lastmod`: the day of the build is not the day they changed.
 */
export const renderSitemap = (posts: SitemapPost[], legalSlugs: string[]): string => {
    const inEveryLocale = (paths: string[]) =>
        LOCALES.flatMap((locale) => paths.map((path) => urlEntry(localeBase(locale) + (path === '/' ? '' : path))));

    const entries = [
        ...inEveryLocale(INDEXABLE_PAGES),
        ...posts.map(({ locale, category, slug, lastmod }) =>
            urlEntry(`${localeBase(locale)}/blog/${category.toLowerCase()}/${slug}`, lastmod)
        ),
        ...inEveryLocale(legalSlugs.map((slug) => `/legal/${slug}`)),
    ];

    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        entries.join('\n\n'),
        '</urlset>',
        '',
    ].join('\n');
};
