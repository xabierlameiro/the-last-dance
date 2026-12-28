/** @jest-environment node */
import type { GET as Get } from '../app/error-page/[status]/[lang]/route';

let GET: typeof Get;

const ask = (status: string, lang: string, headers: Record<string, string> = {}) =>
    GET(new Request('https://internal/', { headers: { host: 'localhost:3000', ...headers } }), {
        params: Promise.resolve({ status, lang }),
    });

describe('the error pages', () => {
    const fetchPage = jest.spyOn(globalThis, 'fetch');

    // Each test with a server that has not read any page yet.
    beforeEach(async () => {
        jest.resetModules();
        ({ GET } = await import('../app/error-page/[status]/[lang]/route'));
        process.env.SITE_ORIGINS = 'http://localhost:3000,https://preview.example';
        fetchPage.mockReset().mockResolvedValue(new Response('<html>page</html>'));
    });
    afterAll(() => {
        delete process.env.SITE_ORIGINS;
    });

    it.each([
        ['404', 'es', 'http://localhost:3000/site/es/not-found-page'],
        ['500', 'gl', 'http://localhost:3000/site/gl/server-error'],
    ])('answers %s in %s with the page of the build', async (status, lang, url) => {
        const response = await ask(status, lang);

        expect(fetchPage).toHaveBeenCalledWith(url, expect.anything());
        expect(response.status).toBe(Number(status));
        expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8');
        await expect(response.text()).resolves.toBe('<html>page</html>');
    });

    it('reads each page once', async () => {
        await ask('404', 'es');
        const again = await ask('404', 'es');

        await expect(again.text()).resolves.toBe('<html>page</html>');
        expect(fetchPage).toHaveBeenCalledTimes(1);

        await ask('404', 'gl');
        expect(fetchPage).toHaveBeenCalledTimes(2);
    });

    it('asks again after a failure', async () => {
        jest.spyOn(console, 'error').mockImplementation(() => undefined);
        fetchPage.mockRejectedValueOnce(new Error('down'));
        await ask('404', 'es');

        await expect((await ask('404', 'es')).text()).resolves.toBe('<html>page</html>');
    });

    it('asks the host of the visitor behind a proxy', async () => {
        await ask('404', 'en', { 'x-forwarded-host': 'preview.example' });

        expect(fetchPage).toHaveBeenCalledWith('https://preview.example/site/en/not-found-page', expect.anything());
    });

    it.each(['evil.example', 'localhost:3000/robots.txt?x=', 'localhost:3000#', 'preview.example.evil', ''])(
        'does not ask "%s", which is not ours',
        async (host) => {
            await ask('404', 'en', { 'x-forwarded-host': host });

            expect(fetchPage).toHaveBeenCalledWith('http://localhost:3000/site/en/not-found-page', expect.anything());
        },
    );

    it.each([
        ['fails', () => Promise.reject(new Error('down'))],
        ['is not there', () => Promise.resolve(new Response('Forbidden', { status: 403 }))],
    ])('answers with a plain page, not cached, when the page %s', async (_, answer) => {
        jest.spyOn(console, 'error').mockImplementation(() => undefined);
        fetchPage.mockImplementation(answer);
        const response = await ask('404', 'es');

        expect(response.status).toBe(404);
        expect(response.headers.get('cache-control')).toBe('no-store');
        await expect(response.text()).resolves.toMatch(/<html lang="es">.*<h1>404/);
    });

    it.each([
        ['200', 'en'],
        ['404', 'fr'],
        ['constructor', 'en'],
    ])('asks for nothing with %s and %s', async (status, lang) => {
        expect((await ask(status, lang)).status).toBe(404);
        expect(fetchPage).not.toHaveBeenCalled();
    });
});
