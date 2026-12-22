import { readPostPage } from '@/helpers/postPage';

/**
 * gsc-indexing-hygiene D3. `getPostBySlug` resolves a post on slug and locale alone, so before this
 * guard every category segment served every slug at 200 — /blog/javascript/npm-token-solution-error
 * and /blog/react/npm-token-solution-error both answered 200 with a canonical under /blog/error/,
 * verified on production 2026-09-23. The duplicate surface was every (segment, slug, locale) triple.
 *
 * These run against the real corpus rather than a fixture, because the invariant being pinned is
 * about the post's own facets: the segments that must keep rendering are exactly the ones the
 * proxy's `?tag=` rewrite produces, and a fixture whose only tag equals its category cannot
 * tell the two cases apart.
 */
const ENGLISH = { category: 'error', slug: 'npm-token-solution-error' };
const SPANISH = { category: 'error', slug: 'npm-token-solucion-error' };

describe('a post requested under a segment it does not carry', () => {
    it.each(['javascript', 'react', 'nextjs'])('redirects /blog/%s/<slug> to the canonical URL', (category) => {
        const page = readPostPage({ ...ENGLISH, category }, 'en');

        expect(page).toEqual({ redirectTo: `/blog/error/${ENGLISH.slug}` });
    });

    // The destination has to carry the locale prefix, or a Spanish reader is sent to a URL that
    // redirects again — or worse, to the English post.
    it('keeps the locale prefix on the destination', () => {
        const page = readPostPage({ ...SPANISH, category: 'javascript' }, 'es');

        expect(page).toEqual({ redirectTo: `/es/blog/error/${SPANISH.slug}` });
    });
});

describe('a post requested under one of its own facets', () => {
    // `ci` is a tag of this post, not its category: this is the path the rewrite takes
    // for /blog/error/<slug>?tag=ci, and a redirect here would bounce every tag click out of the
    // blog — the SDD-009 regression.
    it.each(['error', 'npm', 'yarn', 'ci'])('renders /blog/%s/<slug>', (category) => {
        const page = readPostPage({ ...ENGLISH, category }, 'en');

        expect(page).not.toHaveProperty('redirectTo');
        expect(page).toHaveProperty('post.meta.slug', ENGLISH.slug);
    });

    it('still 404s a slug that does not exist', () => {
        const page = readPostPage({ category: 'error', slug: 'no-existe-esto' }, 'en');

        expect(page).toBeNull();
    });
});
