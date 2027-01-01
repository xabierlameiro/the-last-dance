'use client';

import React from 'react';
import NextLink from 'next/link';
import { useParams, usePathname, useRouter, useSelectedLayoutSegments } from 'next/navigation';
import { defaultLocale } from '@/constants/site';
import { withLocale, withoutLocale } from '@/helpers/locale';
import { noteArrival, notePrefetch, pushTogether } from './together';

/**
 * Navigation with the language of the page. Every public URL is served from /site/<lang>/ by a rewrite
 * (`siteRewrites`), so the server and the browser do not see the same path, and `usePathname` breaks
 * hydration in anything it renders. The segments and the params are the same on both sides.
 */

/** Segments that can not use the name of their URL, which Next keeps for itself. */
const RESERVED: Record<string, string> = { 'not-found-page': '/404', 'server-error': '/500' };

type Router = Pick<ReturnType<typeof useRouter>, 'push' | 'back' | 'prefetch'>;

const RouteContext = React.createContext<{ route: string; router: Router | null }>({ route: '/', router: null });

/** Without route groups, which are not in the URL. The catch-all of `[lang]` gives its segments in one string. */
const routeOf = (segments: string[]): string => {
    const [section, ...rest] = segments
        .flatMap((segment) => segment.split('/'))
        .filter((segment) => !segment.startsWith('('));
    if (!section) return '/';
    if (section === 'blog' && rest.length === 2) return '/blog/[category]/[slug]';
    if (section === 'legal') return '/legal/[slug]';
    return RESERVED[section] ?? `/${section}`;
};

/** Goes right under the layout of the site: the segments are read from there. */
export const RouteProvider = ({ children }: { children: React.ReactNode }) => {
    const router = useRouter();
    const route = routeOf(useSelectedLayoutSegments() ?? []);
    const value = React.useMemo(() => ({ route, router }), [route, router]);
    // A change of language mounts it again, and any other page changes the path.
    const path = usePathname();
    React.useEffect(noteArrival, [path]);

    return <RouteContext.Provider value={value}>{children}</RouteContext.Provider>;
};

const CRASHED = { route: '/500', router: null };

/** For what replaces a broken page. Every link loads the document again: `global-error` has no router. */
export const CrashRouteProvider = ({ children }: { children: React.ReactNode }) => (
    <RouteContext.Provider value={CRASHED}>{children}</RouteContext.Provider>
);

/** The route without language, with its pattern when it has params: `/legal/[slug]`. */
export const useRoute = (): string => React.useContext(RouteContext).route;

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

/** What the address bar shows, in the form of an `href`. */
export const currentHref = (): string => window.location.pathname + window.location.search + window.location.hash;

/** Counts the navigations. The last one that the visitor asked for wins, also while another gets ready. */
let lastPush = 0;

export const useNavigate = () => {
    const { router } = React.useContext(RouteContext);
    const current = useLocale();

    return React.useMemo(
        () => ({
            /** Nothing when it is the open page: Next would drop every other window. */
            push: (href: string, locale = current) => {
                const target = withLocale(href, locale);
                if (target === currentHref()) return;
                lastPush += 1;
                if (router) router.push(target);
                else window.location.assign(target);
            },
            /** The last one, with the others open behind it. `onLeave` runs just before. */
            pushAll: async (hrefs: string[], onLeave: () => void): Promise<boolean> => {
                const mine = (lastPush += 1);
                if (!router) {
                    window.location.assign(hrefs.at(-1) ?? currentHref());
                    return true;
                }
                // Back and Forward do not go through here.
                const onTraverse = () => (lastPush += 1);
                window.addEventListener('popstate', onTraverse);
                const hasLeft = await pushTogether(router, hrefs, { isWanted: () => mine === lastPush, onLeave });
                window.removeEventListener('popstate', onTraverse);
                return hasLeft;
            },
            back: () => (router ? router.back() : window.history.back()),
        }),
        [router, current],
    );
};

/** Whether the link around it is loading its page. */
export { useLinkStatus } from 'next/link';

type LinkProps = Omit<React.ComponentProps<typeof NextLink>, 'href' | 'locale'> & {
    href: string;
    /** Another language than the one of the page. */
    locale?: string;
    /** Added to the address by a click, and not to the `href`: crawlers do not see it. */
    clickQuery?: string;
};

/**
 * Prefetches when the visitor points at the link or focuses it, not when it comes into view. A page shows
 * dozens of links and Next asks for each with a query that depends on where it is asked from, so the cache
 * hardly ever has the answer and every visit, crawlers included, reached the server for pages nobody opened.
 *
 * It asks for the whole page. The default of Next asks for each part on its own, and with a slot per app that is
 * 14 requests for a link instead of 2.
 */
export const Link = ({
    href,
    locale,
    clickQuery,
    prefetch,
    onNavigate,
    onMouseEnter,
    onTouchStart,
    onFocus,
    ...props
}: LinkProps) => {
    const current = useLocale();
    const { router } = React.useContext(RouteContext);
    const [isWanted, setIsWanted] = React.useState(false);
    const shown = withLocale(href, locale ?? current);
    const target = clickQuery ? `${shown}?${clickQuery}` : shown;

    const want = () => {
        if (prefetch === undefined) notePrefetch(target);
        setIsWanted(true);
    };

    // Next prefetches the `href`, which is not where this click goes.
    React.useEffect(() => {
        if (clickQuery && isWanted) router?.prefetch(target, { kind: 'full' });
    }, [clickQuery, isWanted, router, target]);

    return (
        <NextLink
            href={shown}
            onNavigate={(event) => {
                lastPush += 1;
                onNavigate?.(event);
                // The open page stays as it is: Next would drop every other window.
                if (target === currentHref()) event.preventDefault();
                else if (!router) {
                    event.preventDefault();
                    window.location.assign(target);
                } else if (clickQuery) {
                    event.preventDefault();
                    router.push(target);
                }
            }}
            prefetch={prefetch ?? (isWanted && !clickQuery)}
            onMouseEnter={(event) => {
                want();
                onMouseEnter?.(event);
            }}
            onTouchStart={(event) => {
                want();
                onTouchStart?.(event);
            }}
            onFocus={(event) => {
                want();
                onFocus?.(event);
            }}
            {...props}
        />
    );
};
