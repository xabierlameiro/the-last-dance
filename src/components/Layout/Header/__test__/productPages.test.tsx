import { act, render, screen } from '@/test';
import { useSelectedLayoutSegments } from 'next/navigation';
import { useWindows, WindowsProvider, type WindowsAction } from '@/context/windows';
import { RouteProvider } from '@/navigation';
import Header from '..';

jest.mock('@/components/GithubStars', () => {
    const GithubStars = () => <div data-testid="site-stars" />;
    GithubStars.displayName = 'GithubStars';
    return GithubStars;
});

jest.mock('@/components/CryptoPrice', () => {
    const CryptoPrice = () => <div />;
    CryptoPrice.displayName = 'CryptoPrice';
    return CryptoPrice;
});

/** Lets a test move the windows of the desktop. */
const dispatch = jest.fn<void, [WindowsAction]>();
const Windows = () => {
    dispatch.mockImplementation(useWindows().dispatch);
    return null;
};

const renderAt = (pathname: string) => {
    (useSelectedLayoutSegments as jest.Mock).mockReturnValue(pathname.split('/').slice(1));
    return render(
        <RouteProvider>
            <WindowsProvider>
                <Windows />
                <Header />
            </WindowsProvider>
        </RouteProvider>,
    );
};

describe('Header on the product pages', () => {
    it.each(['/next-leak', '/next-coverage', '/dotenv-codegen', '/bitcoin'])(
        'leaves the site star count out of %s',
        (pathname) => {
            const { unmount } = renderAt(pathname);
            expect(screen.queryByTestId('site-stars')).not.toBeInTheDocument();
            unmount();
        },
    );

    it('keeps it on the rest of the site', () => {
        const { unmount } = renderAt('/settings');
        expect(screen.getByTestId('site-stars')).toBeInTheDocument();
        unmount();
    });
});

describe('Header with several windows', () => {
    it('follows the app in front, and is of the Finder when nothing is open', () => {
        renderAt('/next-leak');
        expect(screen.getByText('nextLeak.breadcrumb')).toBeInTheDocument();

        act(() => {
            dispatch({ type: 'mount', app: 'settings' });
            dispatch({ type: 'show', app: 'settings' });
        });
        expect(screen.getByText('settings.breadcrumb')).toBeInTheDocument();
        expect(screen.getByTestId('site-stars')).toBeInTheDocument();

        act(() => {
            dispatch({ type: 'hide', app: 'settings', how: 'minimised', toDesktop: false });
            dispatch({ type: 'hide', app: 'nextLeak', how: 'closing', toDesktop: false });
        });
        expect(screen.getByText('desktop.breadcrumb')).toBeInTheDocument();
        expect(screen.getByTestId('site-stars')).toBeInTheDocument();
    });
});
