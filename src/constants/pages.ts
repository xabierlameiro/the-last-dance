/**
 * The top-level pages, by whether a search engine should list them. Read by the sitemap, so it does not
 * depend on where a page's file lives. `pages.test.ts` fails when a page is in neither list.
 */
export const INDEXABLE_PAGES = ['/', '/bitcoin', '/dotenv-codegen', '/next-coverage', '/next-leak'];

/** Pages with nothing to find in them. Each one also carries `noindex`. */
export const UNLISTED_PAGES = ['/404', '/500', '/comments', '/settings', '/survey'];
