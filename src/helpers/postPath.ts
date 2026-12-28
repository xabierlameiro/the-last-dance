/**
 * tag-facets-as-query-param. A post used to be linked at /blog/<tag>/<slug> for every tag it
 * carries, so each post had one URL per tag and Google sometimes picked a tag URL over the declared
 * canonical. Every internal link now points at the post's own category path, and the segment being
 * browsed rides along as `?tag=` when it is not that category. A rewrite serves that URL
 * from the tag render (`siteRewrites`), so the listing and the highlighted tag look exactly as before.
 */

/** The shape of a `?tag=` value that is rewritten to the tag render. Anything else serves the plain post. */
export const TAG_VALUE_PATTERN = '[a-z0-9-]+';

/**
 * @description The path of a post as linked from a taxonomy listing.
 * @param post - The post's `category` and `slug` from its frontmatter.
 * @param browsedSegment - The category or tag the reader is browsing, if any.
 * @returns `/blog/<category>/<slug>`, plus `?tag=<segment>` when browsing something other than the
 * post's own category.
 */
export const postPath = (post: { category: string; slug: string }, browsedSegment?: string): string => {
    const category = post.category.toLowerCase();
    const path = `/blog/${category}/${post.slug}`;
    const segment = browsedSegment?.toLowerCase();
    return segment && segment !== category ? `${path}?tag=${encodeURIComponent(segment)}` : path;
};

/** @description Whether a category or a tag, as it stands in the URL, lists a post. */
export const isInSegment = (post: { category: string; tags: string[] }, segment: string): boolean =>
    post.category.toLowerCase() === segment.toLowerCase() || post.tags.includes(segment);
