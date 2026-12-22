/** @jest-environment node */
import { GET } from '../app/error-page/[status]/[lang]/route';

const ask = (status: string, lang: string, headers: Record<string, string> = {}) =>
    GET(new Request('https://internal/', { headers: { host: 'localhost:3000', ...headers } }), {
        params: Promise.resolve({ status, lang }),
    });

describe('the error pages', () => {
    const fetchPage = jest.spyOn(globalThis, 'fetch');

    beforeEach(() => fetchPage.mockReset().mockResolvedValue(new Response('<html>page</html>')));

    it.each([
        ['404', 'es', 'http://localhost:3000/site/es/not-found-page'],
        ['500', 'gl', 'http://localhost:3000/site/gl/server-error'],
    ])('answers %s in %s with the page of the build', async (status, lang, url) => {
        const response = await ask(status, lang);

        expect(fetchPage).toHaveBeenCalledWith(url);
        expect(response.status).toBe(Number(status));
        expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8');
        await expect(response.text()).resolves.toBe('<html>page</html>');
    });

    it('asks the host of the visitor behind a proxy', async () => {
        await ask('404', 'en', { 'x-forwarded-host': 'xabierlameiro.com', 'x-forwarded-proto': 'https' });

        expect(fetchPage).toHaveBeenCalledWith('https://xabierlameiro.com/site/en/not-found-page');
    });

    it.each([
        ['200', 'en'],
        ['404', 'fr'],
    ])('asks for nothing with %s and %s', async (status, lang) => {
        expect((await ask(status, lang)).status).toBe(404);
        expect(fetchPage).not.toHaveBeenCalled();
    });
});
