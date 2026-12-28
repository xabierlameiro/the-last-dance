/** @jest-environment node */
import fetchMock from 'jest-fetch-mock';
import * as z from 'zod/mini';
import { fetchJson } from '../http';

const schema = z.object({ price: z.number() });

describe('fetchJson', () => {
    beforeEach(() => fetchMock.resetMocks());

    it('gives the fields of the schema', async () => {
        fetchMock.mockResponseOnce(JSON.stringify({ price: 2, other: 'x' }));

        await expect(fetchJson('https://prices.example/v1', schema)).resolves.toEqual({ price: 2 });
    });

    it('stops waiting for a server that does not answer', async () => {
        fetchMock.mockResponseOnce(JSON.stringify({ price: 2 }));

        await fetchJson('https://prices.example/v1', schema);

        expect(fetchMock.mock.calls[0]?.[1]?.signal).toBeInstanceOf(AbortSignal);
    });

    it.each([
        ['answers an error', '', 503, 'prices.example answered 503'],
        ['changes a field', JSON.stringify({ price: '2' }), 200, 'prices.example did not match: price expected number'],
    ])('names the server when it %s', async (_case, body, status, message) => {
        fetchMock.mockResponseOnce(body, { status });

        await expect(fetchJson('https://prices.example/v1?key=secret', schema)).rejects.toThrow(message);
    });
});
