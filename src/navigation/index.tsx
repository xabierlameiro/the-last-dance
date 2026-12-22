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

const routeOf = ([section, ...rest]: string[]): string => {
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

type LinkProps = Omit<React.ComponentProps<typeof NextLink>, 'href'> & { href: string };

export const Link = ({ href, ...props }: LinkProps) => <NextLink href={withLocale(href, useLocale())} {...props} />;
