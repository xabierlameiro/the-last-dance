import { withLocale, withoutLocale } from '../locale';

describe('withoutLocale', () => {
    it.each([
        ['/', '/'],
        ['/es', '/'],
        ['/en', '/'],
        ['/es/settings', '/settings'],
        ['/settings', '/settings'],
        ['/site/gl/blog/nextjs/a', '/blog/nextjs/a'],
        ['/essay', '/essay'],
    ])('turns %s into %s', (path, expected) => expect(withoutLocale(path)).toBe(expected));
});

describe('withLocale', () => {
    it.each([
        ['/', 'es', '/es'],
        ['/settings', 'gl', '/gl/settings'],
        ['/settings', 'en', '/settings'],
        ['/blog/nextjs/a?tag=node', 'es', '/es/blog/nextjs/a?tag=node'],
        ['/es/blog/nextjs/a', 'es', '/es/blog/nextjs/a'],
        ['https://example.com', 'es', 'https://example.com'],
        ['//example.com', 'es', '//example.com'],
        ['#faq', 'es', '#faq'],
    ])('links %s in %s to %s', (href, locale, expected) => expect(withLocale(href, locale)).toBe(expected));
});
