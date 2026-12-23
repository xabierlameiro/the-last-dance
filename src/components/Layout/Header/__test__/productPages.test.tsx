import { render, screen } from '@/test';
import { useSelectedLayoutSegments } from 'next/navigation';
import { DialogProvider } from '@/context/dialog';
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

const renderAt = (pathname: string) => {
    (useSelectedLayoutSegments as jest.Mock).mockReturnValue(pathname.split('/').slice(1));
    return render(
        <RouteProvider>
            <DialogProvider>
                <Header />
            </DialogProvider>
        </RouteProvider>
    );
};

describe('Header on the product pages', () => {
    it.each(['/next-leak', '/next-coverage', '/dotenv-codegen', '/bitcoin'])('leaves the site star count out of %s', (pathname) => {
        const { unmount } = renderAt(pathname);
        expect(screen.queryByTestId('site-stars')).not.toBeInTheDocument();
        unmount();
    });

    it('keeps it on the rest of the site', () => {
        const { unmount } = renderAt('/settings');
        expect(screen.getByTestId('site-stars')).toBeInTheDocument();
        unmount();
    });
});
