/** @jest-environment node */
import fetchMock from 'jest-fetch-mock';
import { GET } from '../../app/api/xrp/route';
import { ask } from '../../__test__/apiRequest';

describe('/api/xrp', () => {
    beforeEach(() => {
        jest.spyOn(console, 'error').mockImplementation(() => undefined);
        fetchMock.resetMocks();
    });

    it('marks a positive 24h change as Up and signs the percentage', async () => {
        fetchMock.mockResponseOnce(JSON.stringify({ ripple: { eur: 2.12345, eur_24h_change: 3.456 } }));

        const res = await ask(GET);

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({
            price: 2.1235,
            todaySummary: 'Up',
            todayPercentage: '+3.46%',
        });
    });

    // A negative change already carries its own '-', so no sign is prepended
    it('marks a negative 24h change as Down without doubling the sign', async () => {
        fetchMock.mockResponseOnce(JSON.stringify({ ripple: { eur: 1.5, eur_24h_change: -2.5 } }));

        const res = await ask(GET);

        expect(await res.json()).toEqual({
            price: 1.5,
            todaySummary: 'Down',
            todayPercentage: '-2.50%',
        });
    });

    it('returns an error when CoinGecko responds with a failure status', async () => {
        fetchMock.mockResponseOnce('', { status: 503 });

        const res = await ask(GET);

        expect(res.status).toBe(500);
        expect(await res.json()).toEqual({ error: 'Internal server error' });
    });

    it('returns an error when the payload has no ripple entry', async () => {
        fetchMock.mockResponseOnce(JSON.stringify({}));

        const res = await ask(GET);

        expect(res.status).toBe(500);
        expect(await res.json()).toEqual({ error: 'Internal server error' });
    });
});
