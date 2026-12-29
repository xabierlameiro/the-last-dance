import { useParams, usePathname, useRouter, useSelectedLayoutSegments } from 'next/navigation';
import { render, renderHook, screen } from '@/test';
import { CrashRouteProvider, Link, RouteProvider, useNavigate, usePublicPath, useQueryParam, useRoute } from '..';

const speak = (lang: string) => (useParams as jest.Mock).mockReturnValue({ lang });

describe('useRoute', () => {
    it.each([
        [[], '/'],
        [['settings'], '/settings'],
        [['blog', 'error', 'a-post'], '/blog/[category]/[slug]'],
        [['legal', 'cookies-policy'], '/legal/[slug]'],
        [['not-found-page'], '/404'],
        [['server-error'], '/500'],
        // What the catch-all of `[lang]` gives.
        [['blog/error/a-post'], '/blog/[category]/[slug]'],
        [['blog/error'], '/blog'],
    ])('reads %j as %s', (segments, route) => {
        (useSelectedLayoutSegments as jest.Mock).mockReturnValue(segments);

        expect(renderHook(useRoute, { wrapper: RouteProvider }).result.current).toBe(route);
    });
});

describe('links and navigation', () => {
    it('keeps the language of the page', () => {
        speak('gl');
        render(<Link href="/settings">Settings</Link>);

        expect(screen.getByRole('link')).toHaveAttribute('href', '/gl/settings');
    });

    it('goes to a path in the language of the page, or in another', () => {
        speak('es');
        const { result } = renderHook(useNavigate, { wrapper: RouteProvider });
        const { push } = useRouter() as unknown as { push: jest.Mock };

        result.current.push('/');
        result.current.push('/settings', 'en');

        expect(push.mock.calls).toEqual([['/es'], ['/settings']]);
    });

    it('goes nowhere when the page is the open one, with its query and its hash', () => {
        speak('es');
        window.history.replaceState(null, '', '/es/bitcoin?a=b#technical');
        const { result } = renderHook(useNavigate, { wrapper: RouteProvider });
        const { push } = useRouter() as unknown as { push: jest.Mock };
        push.mockClear();

        result.current.push('/bitcoin?a=b#technical');
        expect(push).not.toHaveBeenCalled();
        result.current.push('/bitcoin#technical');
        result.current.push('/bitcoin?a=b#technical', 'gl');

        expect(push.mock.calls).toEqual([['/es/bitcoin#technical'], ['/gl/bitcoin?a=b#technical']]);
        window.history.replaceState(null, '', '/');
    });
});

describe('without a router', () => {
    it('is the error page, and does not ask for a router that is not there', () => {
        (useRouter as jest.Mock).mockImplementation(() => {
            throw new Error('invariant expected app router to be mounted');
        });

        expect(renderHook(useRoute, { wrapper: CrashRouteProvider }).result.current).toBe('/500');
        expect(() => renderHook(useNavigate, { wrapper: CrashRouteProvider })).not.toThrow();
    });
});

describe('the address bar', () => {
    afterEach(() => window.history.replaceState(null, '', '/'));

    it('gives the path without language, with its query', () => {
        window.history.replaceState(null, '', '/es/blog/error/a-post?tag=node');
        (usePathname as jest.Mock).mockReturnValue('/es/blog/error/a-post');

        expect(renderHook(usePublicPath).result.current).toBe('/blog/error/a-post?tag=node');
        expect(renderHook(() => useQueryParam('tag')).result.current).toBe('node');
        expect(renderHook(() => useQueryParam('name')).result.current).toBeUndefined();
    });
});
