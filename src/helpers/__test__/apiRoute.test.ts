/** @jest-environment node */
import { ApiError, apiRoute } from '../apiRoute';
import { ask, cacheOf } from '../../__test__/apiRequest';

describe('apiRoute', () => {
    const log = jest.spyOn(console, 'error');

    beforeEach(() => {
        log.mockReset().mockImplementation(() => undefined);
    });

    it('answers what the route reads, with its cache', async () => {
        const res = await ask(
            apiRoute('public, s-maxage=60', async ({ nextUrl }) => ({ city: nextUrl.searchParams.get('city') })),
            '/api/test?city=limerick%2Bireland'
        );

        expect(res.status).toBe(200);
        expect(cacheOf(res)).toBe('public, s-maxage=60');
        expect(await res.json()).toEqual({ city: 'limerick+ireland' });
    });

    it.each([
        ['throws', () => { throw new ApiError(400, 'city has to be a city name'); }], // prettier-ignore
        ['rejects', () => Promise.reject(new ApiError(400, 'city has to be a city name'))],
    ])('says what is wrong with the request when the route %s an ApiError', async (_case, read) => {
        const res = await ask(apiRoute('public, s-maxage=60', read));

        expect(res.status).toBe(400);
        expect(cacheOf(res)).toBe('no-store');
        expect(await res.json()).toEqual({ error: 'city has to be a city name' });
        expect(log).not.toHaveBeenCalled();
    });

    it('keeps any other error in the log', async () => {
        const error = new Error('token abc is not valid');
        const res = await ask(
            apiRoute('public, s-maxage=60', () => Promise.reject(error)),
            '/api/test?secret=1'
        );

        expect(res.status).toBe(500);
        expect(cacheOf(res)).toBe('no-store');
        expect(await res.json()).toEqual({ error: 'Internal server error' });
        expect(log).toHaveBeenCalledWith('API error:', '/api/test', error);
    });
});
