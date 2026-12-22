/**
 * @description What Next itself decides the proxy runs on, as opposed to what the raw pattern in
 * `config.matcher` says. `proxy.test.ts` covers the proxy's behaviour once it is invoked; this file
 * covers the step before that, and the two disagree in ways that only this API makes visible.
 *
 * `unstable_doesMiddlewareMatch` is Next's own matcher, given the same `config` object the build
 * reads. It is the closest thing to asking the router the question directly.
 *
 * The name still says "Middleware" on 16.3.6 even though the file convention is now `proxy` — there
 * is no `unstable_doesProxyMatch`. Checked against
 * `next/dist/experimental/testing/server/middleware-testing-utils.d.ts`.
 */

import { AsyncLocalStorage } from 'node:async_hooks';

// `next/experimental/testing/server` pulls in Next's app-render storage, which reads
// `globalThis.AsyncLocalStorage` and throws `Invariant: AsyncLocalStorage accessed in runtime where
// it is not available` under jsdom. The edge runtime and Next's own server provide it as a global;
// jsdom does not, so it is provided here before the module is loaded. This is why every import
// below is dynamic: a static one would be hoisted above this assignment and throw.
(globalThis as unknown as { AsyncLocalStorage: unknown }).AsyncLocalStorage = AsyncLocalStorage;

const CRAWLER = { 'user-agent': 'Mozilla/5.0 (compatible; GPTBot/1.2)' };

const doesMatch = async (url: string, headers: Record<string, string> = CRAWLER): Promise<boolean> => {
    const { unstable_doesMiddlewareMatch } = await import('next/experimental/testing/server');
    const { config } = await import('../proxy');
    return unstable_doesMiddlewareMatch({ config, url, headers });
};

describe('what Next compiles config.matcher into', () => {
    it('runs on a post in every locale', async () => {
        await expect(doesMatch('https://xabierlameiro.com/blog/error/solve-address-in-use-error')).resolves.toBe(true);
        await expect(doesMatch('https://xabierlameiro.com/es/blog/error/resolver-direccion-en-uso-error')).resolves.toBe(
            true
        );
        await expect(doesMatch('https://xabierlameiro.com/gl/blog/error/arranxar-direccion-en-uso-erro')).resolves.toBe(
            true
        );
    });

    it('leaves a browser to the cache', async () => {
        const browser = { 'user-agent': 'Mozilla/5.0 Chrome/140.0.0.0' };

        await expect(doesMatch('https://xabierlameiro.com/es', browser)).resolves.toBe(false);
        await expect(doesMatch('https://xabierlameiro.com/blog/error/a-post?tag=node', browser)).resolves.toBe(false);
    });

    it.each(['/', '/es', '/gl'])('runs on the home at %s', async (path) => {
        await expect(doesMatch(`https://xabierlameiro.com${path}`)).resolves.toBe(true);
    });

    it.each(['/llms.txt', '/robots.txt', '/sitemap.xml', '/feed.xml'])('runs on %s, which crawlers read', async (path) => {
        await expect(doesMatch(`https://xabierlameiro.com${path}`)).resolves.toBe(true);
    });

    it.each(['/_next/static/chunks/main.js', '/favicon.ico', '/posts/nextjs-memory-leak.png', '/api/analytics'])(
        'does not run on %s',
        async (path) => {
            await expect(doesMatch(`https://xabierlameiro.com${path}`)).resolves.toBe(false);
        }
    );
});
