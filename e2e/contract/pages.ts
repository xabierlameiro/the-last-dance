import { CAPTURE_TARGETS, LOCALES, type Locale, localisedPath } from '../visual/targets';

/** The error screens are pages too, with a status of their own. */
const ERROR_STATUS: Record<string, number> = { 'not-found-page': 404, 'server-error': 500 };

/** A post with an FAQ, which adds a JSON-LD block the pinned post of `targets.ts` does not have. */
const FAQ_POST: Record<Locale, string> = {
    en: '/blog/nextjs/nextjs-memory-leak-in-production',
    es: '/blog/nextjs/fuga-de-memoria-nextjs-en-produccion',
    gl: '/blog/nextjs/fuga-de-memoria-nextjs-en-producion',
};

const SCREENS = [
    ...CAPTURE_TARGETS,
    { name: 'post-faq', route: 'blog/[category]/[slug]', path: (locale: Locale) => FAQ_POST[locale] },
    { name: 'unknown-page', route: 'not-found-page', path: () => '/this-route-does-not-exist' },
    { name: 'unknown-post', route: 'not-found-page', path: () => '/blog/nextjs/this-post-does-not-exist' },
];

/** Every screen of the site in every language, at the URL that serves it without a redirect. */
export const PAGES = LOCALES.flatMap((locale) =>
    SCREENS.map(({ name, route, path }) => ({
        name: `${name}-${locale}`,
        locale,
        route,
        // `/es`, not `/es/`: the trailing slash is a redirect.
        path: localisedPath(locale, path(locale)).replace(/(.)\/$/, '$1'),
        status: ERROR_STATUS[route] ?? 200,
    }))
);
