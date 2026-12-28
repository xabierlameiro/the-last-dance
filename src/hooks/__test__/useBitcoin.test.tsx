import fetchMock from 'jest-fetch-mock';
import { SWRConfig } from 'swr';
import { render, screen, waitFor } from '@/test';
import fixture from '../../../e2e/visual/fixtures/bitcoin.json';
import { bitcoinSnapshotSchema, type BitcoinSnapshot } from '../../types/bitcoin';
import useBitcoin from '../useBitcoin';

const base = bitcoinSnapshotSchema.parse(fixture);
const NOW = new Date('2026-12-22T15:10:00Z');

const at = (moment: string): BitcoinSnapshot => ({
    ...base,
    generated_at: moment,
    price: { ...base.price, spot: { ...base.price.spot, observed_at: moment } as BitcoinSnapshot['price']['spot'] },
});

const Shown = ({ page }: { page: BitcoinSnapshot | null }) => {
    const { snapshot, late } = useBitcoin(page);
    return <output>{`${snapshot?.generated_at ?? 'nothing'} ${late ? 'late' : 'fine'}`}</output>;
};

const show = (page: BitcoinSnapshot | null) =>
    render(
        <SWRConfig value={{ provider: () => new Map() }}>
            <Shown page={page} />
        </SWRConfig>,
    );

describe('useBitcoin', () => {
    beforeEach(() => {
        fetchMock.resetMocks();
        jest.spyOn(Date, 'now').mockReturnValue(NOW.getTime());
        jest.spyOn(console, 'error').mockImplementation(() => undefined);
    });
    afterEach(() => jest.restoreAllMocks());

    it('replaces an old page with the fresh snapshot, without a warning in between', async () => {
        fetchMock.mockResponseOnce(JSON.stringify(at('2026-12-22T15:00:00Z')));
        show(at('2026-12-22T09:00:00Z'));

        expect(screen.getByRole('status')).toHaveTextContent('2026-12-22T09:00:00Z fine');
        await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('2026-12-22T15:00:00Z fine'));
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('keeps the page when what arrives is older', async () => {
        fetchMock.mockResponseOnce(JSON.stringify(at('2026-12-22T08:00:00Z')));
        show(at('2026-12-22T14:00:00Z'));

        // Late only after the answer, which is how the test knows it has arrived.
        await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('2026-12-22T14:00:00Z late'));
    });

    it('warns about an old page when the API fails', async () => {
        fetchMock.mockResponseOnce('{}', { status: 500 });
        show(at('2026-12-22T09:00:00Z'));

        await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('2026-12-22T09:00:00Z late'));
    });

    it('fills a page that was built without figures', async () => {
        fetchMock.mockResponseOnce(JSON.stringify(at('2026-12-22T15:00:00Z')));
        show(null);

        expect(screen.getByRole('status')).toHaveTextContent('nothing fine');
        await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('2026-12-22T15:00:00Z fine'));
    });
});
