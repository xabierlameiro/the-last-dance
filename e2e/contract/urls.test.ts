import type { APIResponse } from '@playwright/test';
import { expect, test } from '../fixtures';
import { LOCALES, localePrefix } from '../visual/targets';
import { PAGES } from './pages';

/**
 * What every public URL answers: status, destination and headers. Readers, crawlers and years of
 * indexed links depend on it, and neither the unit suite nor the captures see it.
 */
test.describe.configure({ mode: 'parallel' });

const HTML = 'text/html; charset=utf-8';
const DAILY = /^s-maxage=86400\b/;
const NOINDEX = 'noindex, nofollow';

const SECURITY_HEADERS = {
    'strict-transport-security': 'max-age=63072000; includeSubDomains; preload',
    'x-frame-options': 'DENY',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'strict-origin-when-cross-origin',
    'permissions-policy': 'camera=(), microphone=(), geolocation=()',
    'cross-origin-opener-policy': 'same-origin-allow-popups',
    'content-security-policy': expect.stringContaining("default-src 'self'; base-uri 'none'; form-action 'self';"),
};

/** A relative `Location` and an absolute one mean the same, and servers differ on which they send. */
const destination = (response: APIResponse) => {
    const { pathname, search } = new URL(response.headers()['location'] ?? '', response.url());
    return decodeURI(pathname) + search;
};

for (const { name, path, status, route, locale } of PAGES) {
    test(`${name}: ${path} answers ${status}`, async ({ request }) => {
        const response = await request.get(path, { maxRedirects: 0 });
        const html = await response.text();

        expect(response.status()).toBe(status);
        expect(response.headers()).toMatchObject({ ...SECURITY_HEADERS, 'content-type': HTML });
        expect(response.headers()['x-robots-tag']).toBeUndefined();
        expect(html).toContain(`<html lang="${locale}"`);
        // The whole desktop comes from the server, on the error pages too.
        expect(html).toContain('data-testid="dock"');
        if (status === 200 && (route === 'index' || route.startsWith('blog/'))) {
            expect(response.headers()['cache-control']).toMatch(DAILY);
        }
    });
}

const POST = 'make-a-views-counter-with-google-analytics';

const REDIRECTS: [from: string, status: number, to: string][] = [
    ['/es/', 308, '/es'],
    ['/about', 308, '/'],
    ['/en/about', 308, '/'],
    ['/es/about', 308, '/es'],
    ['/gl/about', 308, '/gl'],
    ['/contact', 308, '/'],
    ['/es/contact', 308, '/es'],
    ['/gl/blog/nextjs/contador-de-estrelas-de-github', 308, '/gl/blog/nextjs/contador-de-estrellas-de-github'],
    // A post under another language, under one of its tags and under a segment it does not carry.
    [`/es/blog/nextjs/${POST}`, 308, `/blog/nextjs/${POST}`],
    [`/blog/node/${POST}`, 308, `/blog/nextjs/${POST}`],
    [`/blog/css/${POST}`, 308, `/blog/nextjs/${POST}`],
    [`/blog/nextjs/${POST}?tag=react`, 308, `/blog/nextjs/${POST}`],
];

for (const [from, status, to] of REDIRECTS) {
    test(`${from} redirects to ${to}`, async ({ request }) => {
        const response = await request.get(from, { maxRedirects: 0 });

        expect(response.status()).toBe(status);
        expect(destination(response)).toBe(to);
    });
}

// The path the `?tag=` rewrite serves from, so it can not redirect. Nothing links to it.
test('the tag render names the post as its canonical', async ({ request }) => {
    const response = await request.get(`/blog/node/${POST}?tag=node`, { maxRedirects: 0 });

    expect(response.status()).toBe(200);
    expect(await response.text()).toMatch(new RegExp(`<link rel="canonical" href="[^"]*/blog/nextjs/${POST}"`));
});

for (const prefix of LOCALES.map(localePrefix)) {
    for (const path of ['/blog', '/blog/nextjs', '/blog/not-a-category']) {
        test(`${prefix}${path} redirects to a post in that language`, async ({ request }) => {
            const response = await request.get(prefix + path, { maxRedirects: 0 });

            expect(response.status()).toBe(307);
            expect(destination(response)).toMatch(new RegExp(`^${prefix}/blog/[a-z0-9-]+/[^/?]+$`));
        });
    }
}

const RSS = 'application/rss+xml; charset=utf-8';

const FILES: [path: string, status: number, contentType: string][] = [
    ['/robots.txt', 200, 'text/plain; charset=utf-8'],
    ['/llms.txt', 200, 'text/plain; charset=utf-8'],
    ['/llms-full.txt', 200, 'text/plain; charset=utf-8'],
    ['/sitemap.xml', 200, 'application/xml'],
    ['/feed.xml', 200, RSS],
    ['/feed.es.xml', 200, RSS],
    ['/feed.gl.xml', 200, RSS],
    ['/favicon.png', 200, 'image/png'],
    // Files have no language: under a prefix they are unknown pages.
    ['/es/robots.txt', 404, HTML],
    ['/es/sitemap.xml', 404, HTML],
    ['/foo.txt', 404, HTML],
    ['/x.png', 404, HTML],
];

for (const [path, status, contentType] of FILES) {
    test(`${path} answers ${status} as ${contentType}`, async ({ request }) => {
        const response = await request.get(path, { maxRedirects: 0 });

        expect(response.status()).toBe(status);
        expect(response.headers()).toMatchObject(SECURITY_HEADERS);
        expect(response.headers()['content-type']?.toLowerCase()).toBe(contentType);
    });
}

test('/es/feed.xml answers 404', async ({ request }) => {
    expect((await request.get('/es/feed.xml')).status()).toBe(404);
});

test('/en serves the home without a redirect', async ({ request }) => {
    const response = await request.get('/en', { maxRedirects: 0 });

    expect(response.status()).toBe(200);
    expect(await response.text()).toContain('<html lang="en"');
});

// The API has no language either, but a prefixed URL still has to stay out of the index.
for (const path of ['/es/api/weather', '/en/api/indexed-pages', '/api/nope']) {
    test(`${path} answers 404 and noindex`, async ({ request }) => {
        const response = await request.get(path, { maxRedirects: 0 });

        expect(response.status()).toBe(404);
        expect(response.headers()['x-robots-tag']).toBe(NOINDEX);
    });
}
