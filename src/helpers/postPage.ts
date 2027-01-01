import { getLang } from '@/helpers';
import { locales } from '@/constants/site';
import { getAllCategories, getAllPosts, getLatestPostPath, getPostBySlug, getPostsByLocale } from './fileReader';
import type { PostTranslations } from './postTranslations';

type PostUrl = { locale: string; category: string; slug: string };

const canonicalPath = ({ locale, category, slug }: PostUrl): string =>
    `${getLang(locale)}/blog/${category.toLowerCase()}/${slug}`;

/** The rewrites match a slug in any case, so `/blog/nextjs/Dark-Theme` gets this far. */
const findInAnotherCase = (slug: string): string | null => {
    const post = getAllPosts().find(({ meta }) => meta.slug.toLowerCase() === slug.toLowerCase());
    return post ? canonicalPath(post.meta) : null;
};

/**
 * @description A 301 to the post's own canonical URL, for a slug requested under the wrong locale.
 *
 * SDD-L04 made `findPostBySlug` filter by locale, so a Spanish slug no longer answers under the
 * English prefix — it throws, and the page 404s. Right about the URL being wrong, wrong about what to
 * do next: those URLs had been indexed for months, so the 404 discards the equity they accumulated
 * and leaves Search Console reporting "No se ha encontrado" on pages still taking real traffic
 * (/blog/yarn/npm-token-solucion-erro: 43 impressions in 28 days into a dead end). The article did
 * not disappear, it lives one prefix over.
 *
 * So the slug is looked up again without the locale filter, and if it exists elsewhere the request is
 * redirected instead of dropped. The destination is built from the post's own frontmatter — never
 * from the request — so it is always the canonical URL, the same one `resolveSeoUrls` emits and the
 * sitemap submits. A slug that exists in no locale still 404s.
 *
 * Caveat worth knowing: two posts can legitimately share a slug across locales (the es and gl
 * `integracion-continua-con-github-actions-workflow` are spelled identically), and a locale-less
 * lookup returns whichever comes first in the corpus. Both are translations of the same article, so
 * either destination is a real page and the redirect is stable per build — it just is not meaningful
 * to ask which of the two is "the" target.
 */
const findInAnyLocale = (params: { category: string; slug: string }): string | null => {
    try {
        const { locale, category, slug } = getPostBySlug({ params }).meta;
        return locale && category && slug ? canonicalPath({ locale, category, slug }) : null;
    } catch {
        return findInAnotherCase(params.slug);
    }
};

/**
 * @description What /blog/<category>/<slug> has to answer in a language.
 * @returns The post and its listings, the path to redirect to for good, or null for an unknown slug.
 */
export const readPostPage = (params: { category: string; slug: string }, locale: string) => {
    let post;
    try {
        post = getPostBySlug({ params }, locale);
    } catch {
        // Wrong locale rather than unknown slug? Send it to the real article instead of a dead end.
        const redirectTo = findInAnyLocale(params);
        return redirectTo ? { redirectTo } : null;
    }

    // Faceted URLs: a post is intentionally reachable at one URL per category/tag it
    // carries (/blog/nextjs/<slug> AND /blog/css/<slug>). Each renders the post inside
    // the full-screen blog so the tag submenu keeps navigating between posts — no redirect.
    // The SEO <link rel="canonical"> (built from the post's primary category) consolidates
    // these duplicates for search engines, per Google's faceted-navigation guidance. A 301
    // here used to bounce tag clicks out of the blog, which broke tag navigation (SDD-009).
    //
    // gsc-indexing-hygiene D3: that reasoning covers the post's OWN facets, and nothing else.
    // Because `getPostBySlug` resolves on slug and locale alone, every other segment served 200 too
    // — /blog/javascript/npm-token-solution-error and /blog/react/npm-token-solution-error both
    // answered 200 with a canonical under /blog/error/, verified on production 2026-09-23. The
    // duplicate surface was every (segment, slug, locale) triple, not the handful Search Console
    // happened to list. A segment outside the post's own facets now redirects to the canonical.
    //
    // Tag renders survive because the middleware rewrite targets /blog/<tag>/<slug> with a tag the
    // post carries: tag listings only ever link posts holding that tag, so the rewritten segment is
    // always inside this set. A hand-typed `?tag=` naming a foreign tag falls outside it and lands
    // on the canonical, which is the right answer and cannot loop — the canonical's own segment is
    // the post's category.
    const segment = params.category.toLowerCase();
    const facets = [post.meta.category, ...post.meta.tags].map((facet: string) => facet.toLowerCase());
    if (!facets.includes(segment)) return { redirectTo: canonicalPath(post.meta) };

    return { post };
};

type Translated = { locale: string; category: string; alternate?: { lang: string; url: string }[] | null };

/** @description The same post in the other languages. One that is in one only gives the newest, as the Dock does. */
export const translationsOf = ({ locale, category, alternate }: Translated): PostTranslations =>
    Object.fromEntries(
        locales
            .filter((lang) => lang !== locale)
            .map((lang) => {
                const slug = alternate?.find((other) => other.lang === lang)?.url;
                const path = slug
                    ? canonicalPath({ locale: lang, category, slug })
                    : `${getLang(lang)}${getLatestPostPath(lang)}`;
                return [lang, encodeURI(path)];
            }),
    );

/**
 * @description The posts of a language and its categories and tags, for the window around the posts.
 *
 * Only what the lists show: `content` was most of the page when whole posts travelled here. `category` is
 * there because each link is built from the post's own (`postPath`), and `tags` to know what a tag lists.
 */
export const readBlogIndex = (locale: string) => ({
    posts: getPostsByLocale(locale).map(({ meta }) => ({
        meta: {
            title: meta.title,
            excerpt: meta.excerpt,
            slug: meta.slug,
            category: meta.category,
            tags: meta.tags,
        },
    })),
    ...getAllCategories(locale),
});
