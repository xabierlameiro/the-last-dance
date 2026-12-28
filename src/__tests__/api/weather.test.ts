/** @jest-environment node */
import fetchMock from 'jest-fetch-mock';
import { GET } from '../../app/api/weather/route';
import { weatherSchema } from '../../types/schemas';
import { ask } from '../../__test__/apiRequest';

const GEO_FIXTURE = JSON.stringify({
    results: [{ latitude: 52.66, longitude: -8.63, name: 'Limerick', country: 'Ireland' }],
});

const forecastFixture = (weatherCode: number) =>
    JSON.stringify({
        current: {
            temperature_2m: 21.4,
            relative_humidity_2m: 60,
            precipitation: 0,
            wind_speed_10m: 12.3,
            weather_code: weatherCode,
        },
    });

describe('/api/weather', () => {
    beforeEach(() => {
        jest.spyOn(console, 'error').mockImplementation(() => undefined);
        fetchMock.resetMocks();
    });

    // Regression for SDD-001: icons disappeared because imageUrl was hardcoded to undefined
    it('maps the WMO weather code to a local icon url', async () => {
        fetchMock.mockResponseOnce(GEO_FIXTURE).mockResponseOnce(forecastFixture(3));

        const res = await ask(GET, '/api/weather?cities=limerick');

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual([
            expect.objectContaining({
                city: 'limerick',
                name: 'Overcast',
                grades: '21',
                imageUrl: '/weather/cloud.svg',
            }),
        ]);
    });

    it('leaves imageUrl undefined for unknown weather codes', async () => {
        fetchMock.mockResponseOnce(GEO_FIXTURE).mockResponseOnce(forecastFixture(42));

        const res = await ask(GET, '/api/weather?cities=limerick');

        expect(res.status).toBe(200);
        const [weather] = await res.json();
        expect(weather.city).toBe('limerick');
        expect(weather).not.toHaveProperty('imageUrl');
    });

    /**
     * SDD-L07, criterion 4. A total upstream failure used to answer **200 with `[]`**: the client saw
     * neither an error nor a loading state, so the widget rendered nothing and read as a styling bug.
     */
    it('returns 502 when every upstream call fails', async () => {
        fetchMock.mockReject(new Error('network down'));

        const res = await ask(GET, '/api/weather?cities=limerick,vigo');

        expect(res.status).toBe(502);
        expect(await res.json()).toEqual({ error: 'Weather service unavailable' });
    });

    // One unreachable city must not blank the others.
    //
    // Dispatched by URL rather than by call order: the two cities are fetched concurrently through
    // `Promise.allSettled`, so both geocoding requests go out before either forecast and a queue of
    // `mockResponseOnce` calls lands on the wrong city.
    it('still answers 200 with the cities that did resolve', async () => {
        fetchMock.mockResponse(async (request) => {
            if (request.url.includes('vigo')) throw new Error('network down');
            if (request.url.includes('geocoding-api')) return GEO_FIXTURE;
            return forecastFixture(3);
        });

        const res = await ask(GET, '/api/weather?cities=limerick,vigo');

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual([expect.objectContaining({ city: 'limerick' })]);
        expect(console.error).toHaveBeenCalledWith('Weather:', expect.any(Error));
    });

    // The geocoding response was taken with `as GeocodingResponse` and never checked.
    it('fails when the geocoding response no longer matches its shape', async () => {
        fetchMock.mockResponseOnce(JSON.stringify({ results: [{ latitude: '52.66', longitude: -8.63, name: 'x' }] }));

        const res = await ask(GET, '/api/weather?cities=limerick');

        expect(res.status).toBe(502);
    });

    it.each(['', '?cities=', '?cities=,', '?cities=a,b,c,d,e,f', '?cities=%3Cscript%3E', '?cities=vigo,1'])(
        'refuses "%s" without asking anybody',
        async (query) => {
            const res = await ask(GET, `/api/weather${query}`);

            expect(res.status).toBe(400);
            expect(await res.json()).toEqual({ error: 'cities has to be 1 to 5 city names' });
            expect(fetchMock).not.toHaveBeenCalled();
        }
    );

    it('answers with empty values for a city that nobody knows', async () => {
        fetchMock.mockResponseOnce(JSON.stringify({}));

        const res = await ask(GET, '/api/weather?cities=nowhere');

        expect(weatherSchema.parse(await res.json())).toMatchObject([{ city: 'nowhere', grades: null }]);
    });
});
