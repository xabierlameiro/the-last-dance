import { locales } from '@/constants/site';

const PAGES: Record<string, string> = { '404': 'not-found-page', '500': 'server-error' };

/**
 * An error page with its status. A page of the App Router can only answer 404 with `notFound()`, which
 * sends an empty body that the browser fills in, and no 500 at all. The rewrites bring here every
 * unknown URL (`siteRewrites`), and this answers with the page that the build already made.
 */
export const GET = async (request: Request, { params }: { params: Promise<{ status: string; lang: string }> }) => {
    const { status, lang } = await params;
    const page = PAGES[status];
    if (!page || !locales.includes(lang)) return new Response(null, { status: 404 });

    // The host that was asked, so that a preview shows its own page. `request.url` is the internal one.
    const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
    const protocol = request.headers.get('x-forwarded-proto')?.split(',')[0] ?? 'http';
    const html = await fetch(`${protocol}://${host}/site/${lang}/${page}`);

    return new Response(html.body, {
        status: Number(status),
        headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'public, max-age=0, s-maxage=3600',
        },
    });
};
