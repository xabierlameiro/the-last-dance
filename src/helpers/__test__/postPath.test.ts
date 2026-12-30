import { postPath, tagQuery } from '../postPath';
import { getAllCategories, getPostsByLocale } from '../fileReader';

describe('postPath', () => {
    const post = { category: 'Error', slug: 'solve-address-in-use-error' };

    it('links at the post category', () => {
        expect(postPath(post)).toBe('/blog/error/solve-address-in-use-error');
    });

    it('needs no query when nothing, or the category of the post, is browsed', () => {
        expect(tagQuery(post)).toBeUndefined();
        expect(tagQuery(post, 'error')).toBeUndefined();
        expect(tagQuery(post, 'Error')).toBeUndefined();
    });

    it('keeps any other browsed segment in the query', () => {
        expect(tagQuery(post, 'cli')).toBe('tag=cli');
    });
});

// No sidebar link on the real corpus points at a tag path.
describe('sidebar links', () => {
    it.each(['en', 'es', 'gl'])('never use a tag as the path segment (%s)', (locale) => {
        const categoryOf = new Map(getPostsByLocale(locale).map(({ meta }) => [meta.slug, meta.category.toLowerCase()]));
        const { categories, tags } = getAllCategories(locale);

        for (const { href } of [...categories, ...tags]) {
            const [, segment, slug] = /^\/blog\/([^/]+)\/([^?]+)/.exec(href) ?? [];
            expect(segment).toBe(categoryOf.get(String(slug)));
        }
        for (const { tag, href, clickQuery } of tags) {
            expect(href).not.toContain('?');
            expect(clickQuery).toBe(`tag=${tag.toLowerCase()}`);
        }
    });
});
