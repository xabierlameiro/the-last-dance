/**
 * tag-facets-as-query-param. A post used to be linked at /blog/<tag>/<slug> for every tag it
 * carries, so each post had one URL per tag and Google sometimes picked a tag URL over the declared
 * canonical. Every internal link now points at the post's own category path, and the segment being
 * browsed rides along as `?tag=` when it is not that category. A rewrite serves that URL
 * from the tag render (`siteRewrites`), so the listing and the highlighted tag look exactly as before.
 *
 * The `?tag=` is added by the click and not written in the `href`. In the `href`, crawlers followed 139
 * addresses that are copies of 57 posts.
 */

/** The shape of a `?tag=` value that is rewritten to the tag render. Anything else serves the plain post. */
export const TAG_VALUE_PATTERN = '[a-z0-9-]+';

/** @description The path of a post: `/blog/<category>/<slug>`. */
export const postPath = (post: { category: string; slug: string }): string =>
    `/blog/${post.category.toLowerCase()}/${post.slug}`;

/**
 * @description The query that keeps a tag selected in the post it opens, for the `clickQuery` of a `Link`.
 * @param post - The post's `category` from its frontmatter.
 * @param browsedSegment - The category or tag the reader is browsing, if any.
 * @returns `tag=<segment>`, or nothing when browsing the post's own category.
 */
export const tagQuery = (post: { category: string }, browsedSegment?: string): string | undefined => {
    const segment = browsedSegment?.toLowerCase();
    return segment && segment !== post.category.toLowerCase() ? `tag=${encodeURIComponent(segment)}` : undefined;
};

/** @description Whether a category or a tag, as it stands in the URL, lists a post. */
export const isInSegment = (post: { category: string; tags: string[] }, segment: string): boolean =>
    post.category.toLowerCase() === segment.toLowerCase() || post.tags.includes(segment);
