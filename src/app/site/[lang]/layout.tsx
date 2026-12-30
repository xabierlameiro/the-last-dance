import '@/styles/globals.css';
import '@code-hike/mdx/dist/index.css';
import type { Viewport } from 'next';
import type { ReactNode } from 'react';
import { personJsonLd, websiteJsonLd } from '@/components/SEO/jsonLd';
import SheetBoundary from '@/components/Sheet/SheetBoundary';
import SlotBoundary from '@/components/Window/SlotBoundary';
import { defaultLocale, locales, siteName } from '@/constants/site';
import type { AppId } from '@/constants/apps';
import { THEME_STORAGE_KEY } from '@/constants/theme';
import { jsonLdString } from '@/helpers';
import Shell from '@/views/shell';
import { siteMessages } from '@/intl/pageMessages';

/**
 * Resolves the theme before the first paint.
 *
 * `data-theme` below is rendered as "light" because the server cannot know the visitor's
 * preference — there is no request header for it. `useDarkMode` corrects it, but only after React
 * mounts, and only on the one page that mounts the hook (/settings), so every other route stayed
 * light no matter what the OS said. This blocking script runs in the `<head>`, before the body is
 * painted, on every route: no flash, and no dependency on which components happen to mount.
 */
const themeBootstrap = `(function(){try{var s=localStorage.getItem('${THEME_STORAGE_KEY}');var t=s==='dark'||s==='light'?s:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.setAttribute('data-theme',t)}catch(e){}})()`;

// Next adds `initial-scale=1` unless it is told not to.
export const viewport: Viewport = { width: 'device-width', initialScale: undefined };

/**
 * A page that never regenerates is served by Amplify as a file, and the rule it writes for all of them
 * is longer than what it accepts.
 *
 * A week, because the content only changes with a deploy, which empties the cache anyway. Every
 * regeneration is a render on the CPU of the month. Pages with data of their own set less.
 */
export const revalidate = 604800;

export const generateStaticParams = () => locales.map((lang) => ({ lang }));

type Slot = Exclude<AppId, 'error'>;
type Props = Record<Slot | 'children' | 'peek', ReactNode> & { params: Promise<{ lang: string }> };

const RootLayout = async ({ children, peek, params, ...slots }: Props) => {
    const { lang: locale } = await params;

    return (
        // The script below changes `data-theme` before React compares it.
        <html lang={locale} data-theme="light" suppressHydrationWarning>
            <head>
                <script
                    // skipcq: JS-0440 - static string built at module scope, no user input reaches it
                    dangerouslySetInnerHTML={{ __html: themeBootstrap }}
                />
                {/*
                 * One `theme-color` per scheme so the browser chrome matches the page. These follow
                 * the OS preference rather than an explicit toggle — the meta element has no way to
                 * read localStorage — so a visitor who overrides the theme keeps the chrome of their
                 * OS setting. Values are --blog-background for each theme.
                 */}
                <meta name="theme-color" content="#FFFFFF" media="(prefers-color-scheme: light)" />
                <meta name="theme-color" content="#1E1E1E" media="(prefers-color-scheme: dark)" />
                <meta property="og:site_name" content={siteName} />
                <meta name="twitter:card" content="summary_large_image" />
                <meta name="twitter:site" content="@xlameirodev" />
                <meta name="twitter:creator" content="@xlameirodev" />
                {/*
                 * SDD-L04: `<meta name="google" content="notranslate">` used to sit here. It suppresses
                 * Google's offer to translate the page — on a site that deliberately publishes in three
                 * languages and declares reciprocal hreflang for them. It also does nothing for the
                 * locales that are not covered. Removed; the per-locale `lang` attribute and hreflang
                 * already tell Google what each page is written in.
                 */}
                <link rel="icon" href="/favicon.png" title="The favicon" />
                <link rel="apple-touch-icon" href="/favicon.png" />
                {/*
                 * Feed autodiscovery. This lives in the layout rather than the SEO
                 * component so it is present on every page including the ones SEO does not cover
                 * (the /blog and /blog/<category> hubs, which redirect).
                 * Keep in sync with CHANNELS in scripts/generate-feeds.ts.
                 */}
                <link
                    rel="alternate"
                    type="application/rss+xml"
                    title={`${siteName} — Blog (${locale})`}
                    href={locale === defaultLocale ? '/feed.xml' : `/feed.${locale}.xml`}
                />
                <script
                    type="application/ld+json"
                    key="website-jsonld"
                    // skipcq: JS-0440 - dangerouslySetInnerHTML is safe here for JSON-LD structured data
                    dangerouslySetInnerHTML={{
                        __html: jsonLdString(websiteJsonLd(process.env.NEXT_PUBLIC_DOMAIN)),
                    }}
                />
                <script
                    type="application/ld+json"
                    // skipcq: JS-0440 - dangerouslySetInnerHTML is safe here for JSON-LD structured data
                    dangerouslySetInnerHTML={{
                        __html: jsonLdString(personJsonLd(locale, process.env.NEXT_PUBLIC_DOMAIN)),
                    }}
                />
            </head>
            <body>
                {/* The name the stylesheets use, from the Pages Router. */}
                <div id="__next">
                    <Shell locale={locale} messages={siteMessages(locale)}>
                        {children}
                        {(Object.keys(slots) as Slot[]).map((app) => (
                            <SlotBoundary key={app} app={app}>
                                {slots[app]}
                            </SlotBoundary>
                        ))}
                        <SheetBoundary>{peek}</SheetBoundary>
                    </Shell>
                </div>
            </body>
        </html>
    );
};

export default RootLayout;
