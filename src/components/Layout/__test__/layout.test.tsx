import Layout from '@/layout';
import { act, render, screen } from '@/test';

jest.mock('@/components/CryptoPrice', () => {
    const CryptoPrice = () => <div />;
    CryptoPrice.displayName = 'CryptoPrice';
    return CryptoPrice;
});

describe('Layout component', () => {
    it('should render the header, main and footer', async () => {
        await act(async () =>
            render(
                <Layout>
                    <div />
                </Layout>
            )
        );

        expect(screen.getByTestId('header')).toBeInTheDocument();
        expect(screen.getByTestId('main')).toBeInTheDocument();
        expect(screen.getByTestId('footer')).toBeInTheDocument();
    });
});
