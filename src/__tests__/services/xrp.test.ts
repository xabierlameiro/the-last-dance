/** @jest-environment node */
import fetchMock from 'jest-fetch-mock';
import { readXrpPrice } from '@/services/xrp';

describe('readXrpPrice', () => {
    beforeEach(() => {
        fetchMock.resetMocks();
    });

    it('marks a positive 24h change as Up and signs the percentage', async () => {
        fetchMock.mockResponseOnce(JSON.stringify({ ripple: { eur: 2.12345, eur_24h_change: 3.456 } }));

        expect(await readXrpPrice()).toEqual({
            price: 2.1235,
            todaySummary: 'Up',
            todayPercentage: '+3.46%',
        });
    });

    // A negative change already carries its own '-', so no sign is prepended
    it('marks a negative 24h change as Down without doubling the sign', async () => {
        fetchMock.mockResponseOnce(JSON.stringify({ ripple: { eur: 1.5, eur_24h_change: -2.5 } }));

        expect(await readXrpPrice()).toEqual({
            price: 1.5,
            todaySummary: 'Down',
            todayPercentage: '-2.50%',
        });
    });

    it('fails when CoinGecko responds with a failure status', async () => {
        fetchMock.mockResponseOnce('', { status: 503 });

        await expect(readXrpPrice()).rejects.toThrow();
    });

    it('fails when the payload has no ripple entry', async () => {
        fetchMock.mockResponseOnce(JSON.stringify({}));

        await expect(readXrpPrice()).rejects.toThrow();
    });
});
