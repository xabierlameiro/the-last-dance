import { useParams, usePathname, useRouter, useSelectedLayoutSegments } from 'next/navigation';
import { render, renderHook, screen } from '@/test';
import { Link, RouteProvider, useNavigate, usePublicPath, useQueryParam, useRoute } from '..';

const speak = (lang: string) => (useParams as jest.Mock).mockReturnValue({ lang });

describe('useRoute', () => {
    it.each([
        [[], '/'],
        [['settings'], '/settings'],
        [['blog', 'error', 'a-post'], '/blog/[category]/[slug]'],
        [['legal', 'cookies-policy'], '/legal/[slug]'],
        [['not-found-page'], '/404'],
        [['server-error'], '/500'],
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
        const { result } = renderHook(useNavigate);
        const { push } = useRouter() as unknown as { push: jest.Mock };

        result.current.push('/');
        result.current.push('/settings', 'en');

        expect(push.mock.calls).toEqual([['/es'], ['/settings']]);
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
