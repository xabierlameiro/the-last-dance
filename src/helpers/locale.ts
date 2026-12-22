import { defaultLocale, locales } from '../constants/site.ts';

const PREFIX = new RegExp(`^(?:/site)?/(?:${locales.join('|')})(?=/|$)`, 'i');

/** @description The path without its language: `/es/settings` and `/settings` give `/settings`. */
export const withoutLocale = (path: string): string => path.replace(PREFIX, '') || '/';

/**
 * @description The path in a language. The default one has no prefix. External links, anchors and paths
 * that already name a language stay as they are.
 */
export const withLocale = (href: string, locale: string): string => {
    if (locale === defaultLocale || !/^\/(?!\/)/.test(href) || PREFIX.test(href)) return href;
    return href === '/' ? `/${locale}` : `/${locale}${href}`;
};
