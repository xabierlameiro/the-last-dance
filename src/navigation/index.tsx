'use client';

import React from 'react';
import NextLink from 'next/link';
import { useParams, usePathname, useRouter, useSelectedLayoutSegments } from 'next/navigation';
import { defaultLocale } from '@/constants/site';
import { withLocale, withoutLocale } from '@/helpers/locale';

/**
 * Navigation with the language of the page. Every public URL is served from /site/<lang>/ by a rewrite
 * (`siteRewrites`), so the server and the browser do not see the same path, and `usePathname` breaks
 * hydration in anything it renders. The segments and the params are the same on both sides.
 */

/** Segments that can not use the name of their URL, which Next keeps for itself. */
const RESERVED: Record<string, string> = { 'not-found-page': '/404', 'server-error': '/500' };

const RouteContext = React.createContext('/');

/** Without route groups, which are not in the URL. */
const routeOf = (segments: string[]): string => {
    const [section, ...rest] = segments.filter((segment) => !segment.startsWith('('));
    if (!section) return '/';
    if (section === 'blog' && rest.length === 2) return '/blog/[category]/[slug]';
    if (section === 'legal') return '/legal/[slug]';
    return RESERVED[section] ?? `/${section}`;
};

/** Goes right under the layout of the site: the segments are read from there. */
export const RouteProvider = ({ children }: { children: React.ReactNode }) => (
    <RouteContext.Provider value={routeOf(useSelectedLayoutSegments() ?? [])}>{children}</RouteContext.Provider>
);

/** The route without language, with its pattern when it has params: `/legal/[slug]`. */
export const useRoute = (): string => React.useContext(RouteContext);

export const useLocale = (): string => {
    const lang = useParams<{ lang?: string }>()?.lang;
    return lang ?? defaultLocale;
};

/** A param of the page, readable, and in the form that the front matter uses for its accents. */
export const useParam = (name: string): string => {
    const value = useParams()?.[name];
    return typeof value === 'string' ? decodeURIComponent(value).normalize('NFC') : '';
};

const subscribeToNothing = () => () => undefined;

/** The query of the address bar, empty until the page hydrates because the HTML is the same for all. */
const useSearch = (): string => {
    // A navigation that only changes the query does change the params or the path.
    usePathname();
    useParams();
    return React.useSyncExternalStore(
        subscribeToNothing,
        () => window.location.search,
        () => '',
    );
};

export const useQueryParam = (name: string): string | undefined =>
    new URLSearchParams(useSearch()).get(name) ?? undefined;

/** The address bar without language. Not for rendering: the server does not know it. */
export const usePublicPath = (): string => {
    const pathname = usePathname() ?? '/';
    return withoutLocale(pathname) + useSearch();
};

export const useNavigate = () => {
    const router = useRouter();
    const current = useLocale();

    return React.useMemo(
        () => ({
            push: (href: string, locale = current) => router.push(withLocale(href, locale)),
            back: () => router.back(),
        }),
        [router, current],
    );
};

type LinkProps = Omit<React.ComponentProps<typeof NextLink>, 'href' | 'locale'> & {
    href: string;
    /** Another language than the one of the page. */
    locale?: string;
};

/**
 * Prefetches when the visitor points at the link or focuses it, not when it comes into view. A page shows
 * dozens of links and Next asks for each with a query that depends on where it is asked from, so the cache
 * hardly ever has the answer and every visit, crawlers included, reached the server for pages nobody opened.
 */
export const Link = ({ href, locale, prefetch, onMouseEnter, onTouchStart, onFocus, ...props }: LinkProps) => {
    const current = useLocale();
    const [isWanted, setIsWanted] = React.useState(false);

    return (
        <NextLink
            href={withLocale(href, locale ?? current)}
            prefetch={prefetch ?? (isWanted ? null : false)}
            onMouseEnter={(event) => {
                setIsWanted(true);
                onMouseEnter?.(event);
            }}
            onTouchStart={(event) => {
                setIsWanted(true);
                onTouchStart?.(event);
            }}
            onFocus={(event) => {
                setIsWanted(true);
                onFocus?.(event);
            }}
            {...props}
        />
    );
};
