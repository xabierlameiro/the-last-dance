import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import * as z from 'zod/mini';
import { defaultLocale, locales } from '../constants/site.ts';
import { postPath } from './postPath.ts';

/**
 * tag-facets-as-query-param, step 3. Before `?tag=`, every post was also reachable at
 * /blog/<tag>/<slug> for each of its tags. Those URLs are still crawled and linked from outside, so
 * each one gets a permanent redirect to the post's own category path.
 *
 * gsc-indexing-hygiene D1: the destination used to carry the tag as `?tag=<tag>`, so a reader
 * following an old link landed with the same tag selected. That was the wrong trade. `robots.txt`
 * disallowed `/*?tag=`, so every one of these permanent redirects pointed at a URL Googlebot was
 * forbidden to fetch — confirmed by URL Inspection on 2026-09-23, which reported
 * /blog/error/npm-token-solution-error?tag=ci as "URL is unknown to Google", crawled Never, while
 * its legacy source had been crawled on 2026-09-15. A 308 whose target cannot be read consolidates
 * nothing. The destination is now the canonical URL itself, which is also the shortest possible
 * chain; the `Disallow` came out of robots.txt in the same change, because the `?tag=` URLs the tag
 * listings link internally carry a rel=canonical that a blocked crawler can never read.
 *
 * Each one is written for the default language and for the rest. A tag + slug pair therefore has to map to
 * one destination across locales, and no source may equal a real post URL in any locale; the tests pin
 * both.
 *
 * The `?tag=` rewrite serves /blog/<category>/<slug>?tag= from this same /blog/<tag>/<slug> path.
 * `missing` is what keeps the two apart: the client resolves the rewrites of next.config.ts itself and
 * asks for the data of the rewritten path, and Amplify checks redirects after the proxy. Without it
 * every tag click would bounce. e2e/tag-navigation exercises exactly this transition, so run it
 * against a deployment after any change to the rewrite, the proxy or its matcher.
 *
 * Slugs are percent-encoded in `source` because the matcher compares against the encoded request
 * path: with a raw `ñ` the Galician post's tag URL answered 200 instead of redirecting. The
 * destination is encoded too, because Amplify refuses a deployment with a raw `ñ` in it.
 */

const facetFrontmatterSchema = z.object({
    slug: z.string(),
    category: z.string(),
    tags: z.optional(z.array(z.string())),
});

const PREFIX = `/:lang(${locales.filter((locale) => locale !== defaultLocale).join('|')})`;
const WITHOUT_TAG = [{ type: 'query' as const, key: 'tag' }];

export type FacetRedirect = {
    source: string;
    destination: string;
    permanent: true;
    missing: typeof WITHOUT_TAG;
};

/**
 * @description One permanent redirect per legacy tag URL in the corpus.
 * @param postsDir - The directory holding the `.mdx` posts (`data/blog`).
 * @returns Redirects from /blog/<tag>/<slug> to /blog/<category>/<slug>.
 */
export const legacyFacetRedirects = (postsDir: string): FacetRedirect[] => {
    const destinationBySource = new Map<string, string>();
    const files = fs
        .readdirSync(postsDir, { recursive: true })
        .map(String)
        .filter((file) => file.endsWith('.mdx'));

    for (const file of files) {
        const frontmatter = facetFrontmatterSchema.parse(matter(fs.readFileSync(path.join(postsDir, file), 'utf8')).data);
        const category = frontmatter.category.toLowerCase();
        for (const tag of frontmatter.tags ?? []) {
            const segment = tag.toLowerCase();
            if (segment === category) continue;
            const source = `/blog/${segment}/${encodeURIComponent(frontmatter.slug)}`;
            const destination = encodeURI(postPath(frontmatter));
            const existing = destinationBySource.get(source);
            if (existing && existing !== destination) {
                throw new Error(
                    `Legacy tag URL ${source} would redirect to both ${existing} and ${destination}: two locales share ` +
                        'this slug with different categories. Give one of them its own slug before building.'
                );
            }
            destinationBySource.set(source, destination);
        }
    }

    return [...destinationBySource].flatMap(([source, destination]) => [
        { source, destination, permanent: true, missing: WITHOUT_TAG },
        { source: `${PREFIX}${source}`, destination: `/:lang${destination}`, permanent: true, missing: WITHOUT_TAG },
    ]);
};
