import { locales } from '@/constants/site';

const PAGES = new Map([
    ['404', 'not-found-page'],
    ['500', 'server-error'],
]);

/** When the page can not be read. */
const plainPage = (status: string, lang: string) =>
    `<!DOCTYPE html><html lang="${lang}"><head><title>${status}</title><meta name="robots" content="noindex"></head>` +
    `<body><h1>${status}</h1><p><a href="/">xabierlameiro.com</a></p></body></html>`;

/**
 * Where to read the page from: the host that was asked, so that a preview shows its own page, but only if it
 * is one of ours. Anybody can write any host in a request.
 */
const originOf = (request: Request): string | undefined => {
    const asked = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? '';
    const own = (process.env.SITE_ORIGINS ?? '').split(',').filter(Boolean);
    if (process.env.NODE_ENV === 'development' && /^localhost:\d+$/.test(asked)) return `http://${asked}`;

    return own.find((origin) => new URL(origin).host === asked) ?? own[0];
};

/** The pages already read. They only change with a deploy, and a deploy starts other servers. */
const pages = new Map<string, string>();

const readPage = async (url: string): Promise<string | undefined> => {
    const known = pages.get(url);
    if (known) return known;

    const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(5000) });
    if (!response.ok) return undefined;

    const html = await response.text();
    pages.set(url, html);
    return html;
};

/**
 * An error page with its status. A page of the App Router can only answer 404 with `notFound()`, which
 * sends an empty body that the browser fills in, and no 500 at all. The rewrites bring here every
 * unknown URL (`siteRewrites`), and this answers with the page that the build already made.
 */
export const GET = async (request: Request, { params }: { params: Promise<{ status: string; lang: string }> }) => {
    const { status, lang } = await params;
    const page = PAGES.get(status);
    if (!page || !locales.includes(lang)) return new Response(null, { status: 404 });

    const html = await readPage(`${originOf(request)}/site/${lang}/${page}`).catch((error: unknown) => {
        console.error(`The ${status} page:`, error);
        return undefined;
    });

    return new Response(html ?? plainPage(status, lang), {
        status: Number(status),
        headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': html ? 'public, max-age=0, s-maxage=3600' : 'no-store',
        },
    });
};
