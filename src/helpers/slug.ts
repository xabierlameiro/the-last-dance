/**
 * Path-traversal guard for slugs that reach the filesystem.
 *
 * The same three checks were written out by hand in fileReader and the legal page. Security logic copied drifts: tightening one copy and
 * missing the others is exactly how a traversal hole reopens.
 */

const TRAVERSAL = '..';
const BACKSLASH = '\\';

/**
 * @description A single path segment: no traversal, no separators of either kind.
 * @param {unknown} value - Candidate slug.
 * @returns {boolean} True when the value is safe to join onto a directory path.
 */
export const isSafeSlug = (value: unknown): value is string =>
    typeof value === 'string' &&
    value.length > 0 &&
    !value.includes(TRAVERSAL) &&
    !value.includes('/') &&
    !value.includes(BACKSLASH);
