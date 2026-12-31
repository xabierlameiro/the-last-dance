import { inWindow, render, screen } from '@/test';
import { WindowContext } from '@/context/windows';
import useAnalytics from '../useAnalytics';
import useSWR from 'swr';
import { useParams, usePathname } from 'next/navigation';

jest.mock('swr');

const visit = (pathname: string, lang: string) => {
    (usePathname as jest.Mock).mockReturnValue(pathname);
    (useParams as jest.Mock).mockReturnValue({ lang });
};

const TestComponent = ({ all }: { all?: boolean }) => {
    const { data } = useAnalytics(all);
    return <span data-testid="page-views">{data.pageViews}</span>;
};

describe('useAnalytics hook', () => {
    beforeEach(() => {
        (useSWR as jest.Mock).mockReturnValue({
            data: { pageViews: 5, newUsers: 2 },
            error: undefined,
            isLoading: false,
        });
    });

    /**
     * SDD-L10-T17. This assertion used to expect `?slug=%2Fundefined`.
     *
     * That string was not a decision — it was whatever the broken router mock happened to produce.
     * It had no path and no language, and the test pinned the result as correct. A test is only as truthful as its mock, and this one
     * was asserting a bug.
     */
    it('should request the current path for the active locale', () => {
        render(<TestComponent />);

        expect(useSWR).toHaveBeenCalledWith('/api/analytics?slug=%2F', expect.any(Function), expect.any(Object));
        expect(screen.getByTestId('page-views').textContent).toBe('5');
    });

    // GA4 records `/es/blog/...`, not `/blog/...`.
    it('should prefix the slug with the locale when it is not the default', () => {
        visit('/es/blog/react/hooks', 'es');

        render(<TestComponent />);

        expect(useSWR).toHaveBeenCalledWith(
            '/api/analytics?slug=%2Fes%2Fblog%2Freact%2Fhooks',
            expect.any(Function),
            expect.any(Object),
        );
    });

    it('should not ask for a page when it wants the site-wide totals', () => {
        visit('/blog/react/hooks', 'en');

        render(<TestComponent all />);

        expect(useSWR).toHaveBeenCalledWith('/api/widgets', expect.any(Function), expect.any(Object));
        expect(useSWR).toHaveBeenCalledWith(null, expect.any(Function), expect.any(Object));
    });

    it('should count the page of its own window, not the one in the address bar', () => {
        const own = { isFront: false, href: '/es/blog/react/hooks#intro', close: jest.fn(), isZoomed: false };
        visit('/es/settings', 'es');

        render(
            inWindow(
                'settings',
                <WindowContext value={{ ...own, app: 'blog' }}>
                    <TestComponent />
                </WindowContext>,
            ),
        );

        expect(useSWR).toHaveBeenLastCalledWith(
            '/api/analytics?slug=%2Fes%2Fblog%2Freact%2Fhooks',
            expect.any(Function),
            expect.any(Object),
        );
    });
});
