/** @jest-environment node */
import fetchMock from 'jest-fetch-mock';
import { ask, cacheOf } from '../../__test__/apiRequest';

const loginResponse = (cookie: string | null) =>
    ['', { status: 200, headers: cookie ? { 'set-cookie': cookie } : {} }] as [
        string,
        { status: number; headers: Record<string, string> },
    ];

const VALID_COOKIE = 'ar.loggedUser=tok123; path=/, .AspNet.ApplicationCookie=app456; path=/';

const plantData = (items: Array<{ id: string; value: number }>) => JSON.stringify({ data: { items } });

type Handler = (typeof import('../../app/api/heating/route'))['GET'];

describe('/api/heating', () => {
    const originalEnv = { ...process.env };
    let GET: Handler;

    // SDD-L02 put a module-scoped session cache in this route, which would otherwise leak between
    // tests and make them order-dependent — the second test would silently reuse the first test's
    // cookies. Re-importing per test gives each one a cold cache.
    beforeEach(async () => {
        fetchMock.resetMocks();
        process.env.HEATING_CREDENTIALS = '{"usr":"a","pwd":"b"}';
        delete process.env.ARISTON_USER;
        delete process.env.ARISTON_PASSWORD;
        jest.spyOn(console, 'error').mockImplementation(() => undefined);
        jest.resetModules();
        ({ GET } = await import('../../app/api/heating/route'));
    });

    afterAll(() => {
        process.env = originalEnv;
    });

    it('returns the outside and zone temperatures', async () => {
        fetchMock.mockResponseOnce(...loginResponse(VALID_COOKIE));
        fetchMock.mockResponseOnce(
            plantData([
                { id: 'OutsideTemp', value: 11.5 },
                { id: 'ZoneMeasuredTemp', value: 21.2 },
            ])
        );

        const res = await ask(GET);

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ outsideTemp: 11.5, zoneMeasuredTemp: 21.2 });
    });

    // The finding this phase exists for. Before SDD-L02 every anonymous GET POSTed the owner's real
    // Ariston credentials to the vendor's login endpoint, so a curl loop drove thousands of login
    // attempts at that account and could lock the owner out of their own heating. Two requests must
    // cost one login.
    it('reuses the session instead of re-authenticating on every request', async () => {
        fetchMock.mockResponseOnce(...loginResponse(VALID_COOKIE));
        fetchMock.mockResponseOnce(plantData([{ id: 'OutsideTemp', value: 9 }]));
        fetchMock.mockResponseOnce(plantData([{ id: 'OutsideTemp', value: 9 }]));

        await ask(GET);
        await ask(GET);

        const loginCalls = fetchMock.mock.calls.filter(([url]) => String(url).includes('/Account/Login'));
        expect(loginCalls).toHaveLength(1);
        expect(fetchMock).toHaveBeenCalledTimes(3);
    });

    it('logs in once for two requests that arrive together', async () => {
        fetchMock.mockResponse(async ({ url }) =>
            url.includes('/Account/Login')
                ? { body: '', headers: { 'set-cookie': VALID_COOKIE } }
                : plantData([{ id: 'OutsideTemp', value: 9 }])
        );

        const answers = await Promise.all([ask(GET), ask(GET)]);

        expect(answers.map(({ status }) => status)).toEqual([200, 200]);
        const loginCalls = fetchMock.mock.calls.filter(([url]) => String(url).includes('/Account/Login'));
        expect(loginCalls).toHaveLength(1);
    });

    it.each([
        ['the login fails', { body: '' }],
        ['the plant does not answer', { body: '', headers: { 'set-cookie': VALID_COOKIE } }],
    ])('logs in once for requests that arrive together when %s', async (_case, login) => {
        fetchMock.mockResponse(async ({ url }) => (url.includes('/Account/Login') ? login : { status: 503 }));

        const answers = await Promise.all([ask(GET), ask(GET), ask(GET)]);

        expect(answers.map(({ status }) => status)).toEqual([500, 500, 500]);
        const loginCalls = fetchMock.mock.calls.filter(([url]) => String(url).includes('/Account/Login'));
        expect(loginCalls).toHaveLength(1);
    });

    it('tries to log in again after a login that failed', async () => {
        fetchMock.mockResponseOnce(...loginResponse(null));
        await ask(GET);

        fetchMock.mockResponseOnce(...loginResponse(VALID_COOKIE));
        fetchMock.mockResponseOnce(plantData([{ id: 'OutsideTemp', value: 9 }]));

        expect((await ask(GET)).status).toBe(200);
    });

    // A cookie can be revoked upstream before its TTL expires. That must cost one extra login, not a
    // broken widget until the TTL runs out.
    it('re-authenticates once when a cached session has gone stale', async () => {
        fetchMock.mockResponseOnce(...loginResponse(VALID_COOKIE));
        fetchMock.mockResponseOnce(plantData([{ id: 'OutsideTemp', value: 9 }]));
        await ask(GET);

        // Second request: the cached read fails, then a fresh login and read succeed.
        fetchMock.mockResponseOnce(JSON.stringify({ data: {} }));
        fetchMock.mockResponseOnce(...loginResponse(VALID_COOKIE));
        fetchMock.mockResponseOnce(plantData([{ id: 'OutsideTemp', value: 12 }]));

        const res = await ask(GET);

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ outsideTemp: 12, zoneMeasuredTemp: 0 });
        const loginCalls = fetchMock.mock.calls.filter(([url]) => String(url).includes('/Account/Login'));
        expect(loginCalls).toHaveLength(2);
    });

    it('sets a cache header so the edge absorbs repeat traffic', async () => {
        fetchMock.mockResponseOnce(...loginResponse(VALID_COOKIE));
        fetchMock.mockResponseOnce(plantData([{ id: 'OutsideTemp', value: 9 }]));

        const res = await ask(GET);

        expect(cacheOf(res)).toContain('s-maxage=');
    });

    it('never caches an error response', async () => {
        fetchMock.mockResponseOnce(...loginResponse(null));

        const res = await ask(GET);

        expect(cacheOf(res)).toBe('no-store');
    });

    // Ariston answers 200 with no session cookies when the credentials are rejected
    it('errors when the login response carries no session cookies', async () => {
        fetchMock.mockResponseOnce(...loginResponse(null));

        const res = await ask(GET);

        expect(res.status).toBe(500);
        expect(await res.json()).toEqual({ error: 'Internal server error' });
    });

    it('defaults missing temperature readings to zero', async () => {
        fetchMock.mockResponseOnce(...loginResponse(VALID_COOKIE));
        fetchMock.mockResponseOnce(plantData([{ id: 'SomethingElse', value: 3 }]));

        const res = await ask(GET);

        expect(await res.json()).toEqual({ outsideTemp: 0, zoneMeasuredTemp: 0 });
    });

    it('errors when the plant response has no items', async () => {
        fetchMock.mockResponseOnce(...loginResponse(VALID_COOKIE));
        fetchMock.mockResponseOnce(JSON.stringify({ data: {} }));

        const res = await ask(GET);

        expect(res.status).toBe(500);
        expect(await res.json()).toEqual({ error: 'Internal server error' });
    });

    it('reports a configuration error when credentials are missing', async () => {
        delete process.env.HEATING_CREDENTIALS;

        const res = await ask(GET);

        expect(res.status).toBe(500);
        expect(await res.json()).toEqual({ error: 'Configuration error' });
        expect(fetchMock).not.toHaveBeenCalled();
    });

    describe('with the user and password in separate variables', () => {
        beforeEach(() => {
            delete process.env.HEATING_CREDENTIALS;
            process.env.ARISTON_USER = 'me@example.com';
            process.env.ARISTON_PASSWORD = 'p"w';
        });

        it('logs in with them', async () => {
            fetchMock.mockResponseOnce(...loginResponse(VALID_COOKIE));
            fetchMock.mockResponseOnce(plantData([{ id: 'OutsideTemp', value: 7 }]));

            const res = await ask(GET);

            expect(res.status).toBe(200);
            const init = fetchMock.mock.calls[0][1] as { body: string };
            expect(JSON.parse(init.body)).toEqual({
                email: 'me@example.com',
                password: 'p"w',
                rememberMe: false,
                language: 'English_Us',
            });
        });

        it('needs both', async () => {
            delete process.env.ARISTON_PASSWORD;

            const res = await ask(GET);

            expect(await res.json()).toEqual({ error: 'Configuration error' });
            expect(fetchMock).not.toHaveBeenCalled();
        });
    });

    // Regression guard: a NEXT_PUBLIC_HEATING fallback used to back up HEATING_CREDENTIALS.
    // Next inlines every NEXT_PUBLIC_* value into the client bundle, so honouring it would
    // publish the Ariston login payload to every visitor. The route must ignore it.
    it('never falls back to a NEXT_PUBLIC_ variable for credentials', async () => {
        delete process.env.HEATING_CREDENTIALS;
        process.env.NEXT_PUBLIC_HEATING = '{"usr":"leaked","pwd":"leaked"}';

        const res = await ask(GET);

        expect(res.status).toBe(500);
        expect(await res.json()).toEqual({ error: 'Configuration error' });
        expect(fetchMock).not.toHaveBeenCalled();

        delete process.env.NEXT_PUBLIC_HEATING;
    });
});
