import fetchMock from 'jest-fetch-mock';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import fixture from '../../../e2e/visual/fixtures/bitcoin.json';
import { readSnapshot } from '../../helpers/bitcoinSnapshot';
import handler from '../../pages/api/bitcoin';
import { createMockResponse, createRequest } from '../../__test__/apiMocks';

const TOKEN = 'a-token';
const { env } = process;

const ask = async () => {
    const res = createMockResponse();
    await handler(createRequest(), res);
    return res;
};

beforeEach(() => {
    fetchMock.resetMocks();
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    process.env = { ...env, BTC_INTEL_API_URL: 'https://api.example.com', BTC_INTEL_API_TOKEN: TOKEN };
});
afterEach(() => {
    process.env = env;
    jest.restoreAllMocks();
});

describe('/api/bitcoin', () => {
    it('answers the snapshot, asked for with the token', async () => {
        fetchMock.mockResponseOnce(JSON.stringify(fixture));
        const res = await ask();

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json.mock.calls[0][0].price.spot.value).toBe(fixture.price.spot.value);
        const [url, options] = fetchMock.mock.calls[0]!;
        expect(String(url)).toBe('https://api.example.com/v1/snapshot');
        expect(options?.headers).toEqual({ Authorization: `Bearer ${TOKEN}` });
    });

    it('leaves out a headline that is not a web address', async () => {
        const [first, second] = fixture.news.headlines;
        const headlines = [{ ...first, url: 'javascript:alert(1)' }, second];
        fetchMock.mockResponseOnce(JSON.stringify({ ...fixture, news: { ...fixture.news, headlines } }));
        const res = await ask();

        expect(res.json.mock.calls[0][0].news.headlines).toEqual([second]);
    });

    it('says that it is not configured without asking anyone', async () => {
        delete process.env.BTC_INTEL_API_TOKEN;
        const res = await ask();

        expect(res.status).toHaveBeenCalledWith(503);
        expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', expect.stringContaining('no-store'));
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it.each([
        ['an error', '', 502],
        ['another shape', JSON.stringify({ ...fixture, schema_version: 2 }), 200],
    ])('hides the reason when the API answers %s', async (_name, body, status) => {
        fetchMock.mockResponseOnce(body, { status });
        const res = await ask();

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ error: 'Internal server error' });
    });
});

describe('the snapshot of the page', () => {
    it('is absent from a build when the API fails', async () => {
        process.env.NEXT_PHASE = PHASE_PRODUCTION_BUILD;
        fetchMock.mockResponseOnce('', { status: 503 });

        await expect(readSnapshot()).resolves.toBeNull();
    });

    it('is not emptied by a server that lost its variables', async () => {
        jest.replaceProperty(process, 'env', { ...process.env, NODE_ENV: 'production', BTC_INTEL_API_URL: '' });

        await expect(readSnapshot()).rejects.toThrow('is missing');
    });

    it('fails a regeneration, so that the previous page stays', async () => {
        fetchMock.mockResponseOnce('', { status: 503 });

        await expect(readSnapshot()).rejects.toThrow('BTC Intel answered 503');
    });
});
