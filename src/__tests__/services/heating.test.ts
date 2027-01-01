/** @jest-environment node */
import fetchMock from 'jest-fetch-mock';

const loginResponse = (cookie: string | null) =>
    ['', { status: 200, headers: cookie ? { 'set-cookie': cookie } : {} }] as [
        string,
        { status: number; headers: Record<string, string> },
    ];

const VALID_COOKIE = 'ar.loggedUser=tok123; path=/, .AspNet.ApplicationCookie=app456; path=/';

const plantData = (items: Array<{ id: string; value: number }>) => JSON.stringify({ data: { items } });

type Service = typeof import('@/services/heating');

const CREDENTIALS = '{"usr":"a","pwd":"b"}';

describe('readHeating', () => {
    const originalEnv = { ...process.env };
    let service: Service;

    const read = () => service.readHeating(CREDENTIALS);

    // SDD-L02 put a module-scoped session cache in this service, which would otherwise leak between
    // tests and make them order-dependent — the second test would silently reuse the first test's
    // cookies. Re-importing per test gives each one a cold cache.
    beforeEach(async () => {
        fetchMock.resetMocks();
        delete process.env.HEATING_CREDENTIALS;
        delete process.env.ARISTON_USER;
        delete process.env.ARISTON_PASSWORD;
        jest.resetModules();
        service = await import('@/services/heating');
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

        expect(await read()).toEqual({ outsideTemp: 11.5, zoneMeasuredTemp: 21.2 });
    });

    // The finding this phase exists for. Before SDD-L02 every anonymous GET POSTed the owner's real
    // Ariston credentials to the vendor's login endpoint, so a curl loop drove thousands of login
    // attempts at that account and could lock the owner out of their own heating. Two requests must
    // cost one login.
    it('reuses the session instead of re-authenticating on every request', async () => {
        fetchMock.mockResponseOnce(...loginResponse(VALID_COOKIE));
        fetchMock.mockResponseOnce(plantData([{ id: 'OutsideTemp', value: 9 }]));
        fetchMock.mockResponseOnce(plantData([{ id: 'OutsideTemp', value: 9 }]));

        await read();
        await read();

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

        const answers = await Promise.all([read(), read()]);

        expect(answers).toHaveLength(2);
        const loginCalls = fetchMock.mock.calls.filter(([url]) => String(url).includes('/Account/Login'));
        expect(loginCalls).toHaveLength(1);
    });

    it.each([
        ['the login fails', { body: '' }],
        ['the plant does not answer', { body: '', headers: { 'set-cookie': VALID_COOKIE } }],
    ])('logs in once for requests that arrive together when %s', async (_case, login) => {
        fetchMock.mockResponse(async ({ url }) => (url.includes('/Account/Login') ? login : { status: 503 }));

        const answers = await Promise.allSettled([read(), read(), read()]);

        expect(answers.map(({ status }) => status)).toEqual(['rejected', 'rejected', 'rejected']);
        const loginCalls = fetchMock.mock.calls.filter(([url]) => String(url).includes('/Account/Login'));
        expect(loginCalls).toHaveLength(1);
    });

    it('tries to log in again after a login that failed', async () => {
        fetchMock.mockResponseOnce(...loginResponse(null));
        await expect(read()).rejects.toThrow('no session cookies');

        fetchMock.mockResponseOnce(...loginResponse(VALID_COOKIE));
        fetchMock.mockResponseOnce(plantData([{ id: 'OutsideTemp', value: 9 }]));

        expect(await read()).toEqual({ outsideTemp: 9, zoneMeasuredTemp: 0 });
    });

    // A cookie can be revoked upstream before its TTL expires. That must cost one extra login, not a
    // broken widget until the TTL runs out.
    it('re-authenticates once when a cached session has gone stale', async () => {
        fetchMock.mockResponseOnce(...loginResponse(VALID_COOKIE));
        fetchMock.mockResponseOnce(plantData([{ id: 'OutsideTemp', value: 9 }]));
        await read();

        // Second request: the cached read fails, then a fresh login and read succeed.
        fetchMock.mockResponseOnce(JSON.stringify({ data: {} }));
        fetchMock.mockResponseOnce(...loginResponse(VALID_COOKIE));
        fetchMock.mockResponseOnce(plantData([{ id: 'OutsideTemp', value: 12 }]));

        expect(await read()).toEqual({ outsideTemp: 12, zoneMeasuredTemp: 0 });
        const loginCalls = fetchMock.mock.calls.filter(([url]) => String(url).includes('/Account/Login'));
        expect(loginCalls).toHaveLength(2);
    });

    // Ariston answers 200 with no session cookies when the credentials are rejected
    it('errors when the login response carries no session cookies', async () => {
        fetchMock.mockResponseOnce(...loginResponse(null));

        await expect(read()).rejects.toThrow();
    });

    it('defaults missing temperature readings to zero', async () => {
        fetchMock.mockResponseOnce(...loginResponse(VALID_COOKIE));
        fetchMock.mockResponseOnce(plantData([{ id: 'SomethingElse', value: 3 }]));

        expect(await read()).toEqual({ outsideTemp: 0, zoneMeasuredTemp: 0 });
    });

    it('errors when the plant response has no items', async () => {
        fetchMock.mockResponseOnce(...loginResponse(VALID_COOKIE));
        fetchMock.mockResponseOnce(JSON.stringify({ data: {} }));

        await expect(read()).rejects.toThrow();
    });

    describe('heatingCredentials', () => {
        it('are the login body when it is configured whole', () => {
            process.env.HEATING_CREDENTIALS = CREDENTIALS;

            expect(service.heatingCredentials()).toBe(CREDENTIALS);
        });

        it('are built from the user and the password', () => {
            process.env.ARISTON_USER = 'me@example.com';
            process.env.ARISTON_PASSWORD = 'p"w';

            expect(JSON.parse(service.heatingCredentials() ?? '')).toEqual({
                email: 'me@example.com',
                password: 'p"w',
                rememberMe: false,
                language: 'English_Us',
            });
        });

        it('need both', () => {
            process.env.ARISTON_USER = 'me@example.com';

            expect(service.heatingCredentials()).toBeUndefined();
        });

        // Next inlines every NEXT_PUBLIC_* value into the client bundle, so honouring one would publish the
        // Ariston login payload to every visitor.
        it('never come from a NEXT_PUBLIC_ variable', () => {
            process.env.NEXT_PUBLIC_HEATING = '{"usr":"leaked","pwd":"leaked"}';

            expect(service.heatingCredentials()).toBeUndefined();

            delete process.env.NEXT_PUBLIC_HEATING;
        });
    });
});
