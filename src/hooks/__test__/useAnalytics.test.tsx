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

const views = () => screen.getByTestId('page-views').textContent;

describe('useAnalytics hook', () => {
    beforeEach(() => {
        (useSWR as jest.Mock).mockReturnValue({
            data: {
                analytics: { pageViews: 120, newUsers: 45 },
                postViews: { '/blog/react/hooks': 7, '/es/blog/react/hooks': 3 },
            },
            error: undefined,
        });
    });

    it('should give the views of the current post', () => {
        visit('/blog/react/hooks', 'en');
        render(<TestComponent />);

        expect(views()).toBe('7');
    });

    // GA4 records `/es/blog/...`, not `/blog/...`.
    it('should look for the post of the active locale', () => {
        visit('/es/blog/react/hooks', 'es');
        render(<TestComponent />);

        expect(views()).toBe('3');
    });

    it('should give the same views from a tag', () => {
        window.history.replaceState(null, '', '/blog/react/hooks?tag=react');
        visit('/blog/react/hooks', 'en');
        render(<TestComponent />);

        expect(views()).toBe('7');
        window.history.replaceState(null, '', '/');
    });

    it('should give zero for a post that nobody has visited', () => {
        visit('/blog/react/brand-new-post', 'en');
        render(<TestComponent />);

        expect(views()).toBe('0');
    });

    it('should give the totals of the site', () => {
        visit('/blog/react/hooks', 'en');
        render(<TestComponent all />);

        expect(views()).toBe('120');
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

        expect(views()).toBe('3');
    });
});
