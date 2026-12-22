import { render, screen } from '@testing-library/react';
import { useRouter } from 'next/router';
import { DialogProvider } from '@/context/dialog';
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
    const router = (jest.requireMock('next/router') as { __defaultRouter: () => object }).__defaultRouter();
    (useRouter as jest.Mock).mockReturnValue({ ...router, pathname, route: pathname, asPath: pathname });
    return render(
        <DialogProvider>
            <Header />
        </DialogProvider>
    );
};

describe('Header on the product pages', () => {
    it.each(['/next-leak', '/next-coverage', '/dotenv-codegen'])('leaves the site star count out of %s', (pathname) => {
        const { unmount } = renderAt(pathname);
        expect(screen.queryByTestId('site-stars')).not.toBeInTheDocument();
        unmount();
    });

    it('keeps it on the rest of the site', () => {
        const { unmount } = renderAt('/blog');
        expect(screen.getByTestId('site-stars')).toBeInTheDocument();
        unmount();
    });
});
