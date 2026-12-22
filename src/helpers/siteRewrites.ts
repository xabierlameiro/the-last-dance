import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { INDEXABLE_PAGES, UNLISTED_PAGES } from '../constants/pages.ts';
import { defaultLocale, locales } from '../constants/site.ts';
import { TAG_VALUE_PATTERN } from './postPath.ts';

/**
 * Maps every public URL to the page that serves it, /site/<lang>/…, and the rest to the 404.
 *
 * It is config and not proxy because Amplify runs the proxy in one region, before its cache: every page
 * it covers waits for that trip.
 *
 * The posts are listed by slug. `notFound()` in a page answers 404 with an empty body that the browser
 * fills in, so an unknown slug must not reach the page. `fallback` sends it to a route handler that
 * answers with the whole page.
 */

type Rule = { source: string; destination: string; has?: Condition[]; missing?: Condition[] };
type Condition = { type: 'query'; key: string; value: string };

/** Of one segment. The home and the error pages have a rule of their own. */
const PAGES = ['blog', ...[...INDEXABLE_PAGES, ...UNLISTED_PAGES].map((page) => page.slice(1))].filter(
    (page) => page && !/^\d+$/.test(page),
);
/** Amplify rejects long rules. The limit is not documented: 800 characters pass and 3,000 do not. */
const MAX_PATTERN = 600;

const mdxFiles = (dir: string): string[] =>
    fs
        .readdirSync(dir, { recursive: true })
        .map(String)
        .filter((file) => file.endsWith('.mdx'));

/**
 * The matcher compares against the encoded path, so a slug with `ñ` is written encoded. In its two forms:
 * some programs send the letter and its tilde apart.
 */
const postSlugs = (dir: string): string[] => [
    ...new Set(
        mdxFiles(dir).flatMap((file) => {
            const slug = String(matter(fs.readFileSync(path.join(dir, file), 'utf8')).data['slug']);
            return [encodeURIComponent(slug), encodeURIComponent(slug.normalize('NFD'))];
        }),
    ),
];

/** `a|b`, `c|d`: alternatives of a pattern, in pieces that Amplify accepts. */
const alternatives = (names: string[]): string[] => {
    const pieces: string[] = [];
    for (const name of names) {
        const last = pieces.at(-1);
        if (last && last.length + name.length < MAX_PATTERN) pieces[pieces.length - 1] = `${last}|${name}`;
        else pieces.push(name);
    }
    return pieces;
};

/**
 * The same rule without a language, which is the default one, and with each. The language is written in the
 * destination and not copied from the URL, because the matcher takes `/ES` for `/es`.
 */
const inEveryLanguage = (source: string, destination: (lang: string) => string, conditions = {}): Rule[] => [
    { source: source || '/', destination: destination(defaultLocale), ...conditions },
    ...locales.map((lang) => ({ source: `/${lang}${source}`, destination: destination(lang), ...conditions })),
];

const page = (to: string) => (lang: string) => `/site/${lang}${to}`;
const error = (status: 404 | 500) => (lang: string) => `/error-page/${status}/${lang}`;

export const siteRewrites = (postsDir: string, legalDir: string) => {
    const legal = mdxFiles(legalDir).map((file) => path.basename(file, '.mdx'));
    // A post browsed from a tag is served from the tag render, whose listing holds the tag's posts.
    const browsingTag = { has: [{ type: 'query', key: 'tag', value: `(?<tag>${TAG_VALUE_PATTERN})` }] };
    const plain = { missing: [{ type: 'query', key: 'tag', value: TAG_VALUE_PATTERN }] };

    return {
        beforeFiles: [
            // First: the destinations of the rules below go through the ones that follow them. The error pages
            // stay open because the route handler asks for them.
            {
                source: `/site/:path((?!(?:${locales.join('|')})/(?:not-found-page|server-error)$).*)`,
                destination: error(404)(defaultLocale),
            },
            ...inEveryLanguage('', page('')),
            ...inEveryLanguage(`/:page(${PAGES.join('|')})`, page('/:page')),
            ...inEveryLanguage(`/legal/:slug(${legal.join('|')})`, page('/legal/:slug')),
            ...inEveryLanguage('/blog/:category', page('/blog/:category')),
            ...alternatives(postSlugs(postsDir)).flatMap((slugs) => [
                ...inEveryLanguage(`/blog/:category/:slug(${slugs})`, page('/blog/:tag/:slug'), browsingTag),
                ...inEveryLanguage(`/blog/:category/:slug(${slugs})`, page('/blog/:category/:slug'), plain),
            ]),
            ...inEveryLanguage('/404', error(404)),
            ...inEveryLanguage('/500', error(500)),
        ] as Rule[],
        afterFiles: [],
        fallback: [
            ...locales.map((lang) => ({ source: `/${lang}/:path*`, destination: error(404)(lang) })),
            // A script or a style that is gone does not need a page.
            { source: '/:path((?!_next/).*)', destination: error(404)(defaultLocale) },
        ],
    };
};
