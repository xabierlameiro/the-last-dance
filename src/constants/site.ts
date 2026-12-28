import type { IntlShape } from 'react-intl';

export const MAX_STEPS = 10;
export const locales = ['en', 'es', 'gl'];
/** Each one in its own language, which is how its readers look for it. */
export const localeNames: Record<string, string> = { en: 'English', es: 'Español', gl: 'Galego' };
export const defaultLocale = 'en';
/** For the files generated before a build, which name the public site whatever host serves it. */
export const siteUrl = 'https://xabierlameiro.com';
/** The repository this site is built from — two components link to it, and `/api/github-stars` reads it. */
export const REPOSITORY_URL = 'https://github.com/xabierlameiro/the-last-dance';
/**
 * The person, as LinkedIn and GitHub name them. SDD-004 A1 used the short form here, which left this
 * site as the only one of the three that did.
 */
export const author = 'Xabier Lameiro Cardama';
/** The site, and the short form of the author's name. */
export const siteName = 'Xabier Lameiro';
export const jobTitle = 'Software Architect';
export const employer = { name: 'hiberus', url: 'https://www.hiberus.com' };
const profiles = {
    // The Wikidata item Q141178217 used to lead this list. Wikidata deleted it on 2026-10-24
    // (RfD: does not meet the notability policy), so it now 404s and would only point the Person
    // entity at a page that no longer exists.
    linkedin: 'https://www.linkedin.com/in/xabierlameiro',
    github: 'https://github.com/xabierlameiro',
    npm: 'https://www.npmjs.com/~xlameiro',
    reddit: 'https://www.reddit.com/user/xlameiro',
    x: 'https://x.com/xlameirodev',
};
export const socialNetworks = Object.values(profiles);

// The Person JSON-LD renders from the layout, which sits outside the IntlProvider and so cannot
// use useIntl() — hence a plain map keyed by locale rather than a translation id. Schema.org
// *vocabulary* stays English by design, but text values must match the language of the page they
// describe: Google requires structured data to be a true representation of the visible content,
// and it infers page language from that content, not from `lang` or the URL.
export const personDescription: Record<string, string> = {
    en: `Software architect at ${employer.name}, from Galicia, Spain. Builds web products for the banking and retail sectors — CaixaBank, Openbank and Inditex — working mainly with React, Next.js and TypeScript, with a focus on testing, security and web performance, and an interest in automation and the IoT.`,
    es: `Arquitecto de software en ${employer.name}, de Galicia. Desarrolla productos web para los sectores bancario y retail —CaixaBank, Openbank e Inditex— trabajando sobre todo con React, Next.js y TypeScript, centrado en testing, seguridad y rendimiento web, y con interés en la automatización y el IoT.`,
    gl: `Arquitecto de software en ${employer.name}, de Galicia. Desenvolve produtos web para os sectores bancario e retail —CaixaBank, Openbank e Inditex— traballando sobre todo con React, Next.js e TypeScript, centrado en testing, seguridade e rendemento web, e con interese na automatización e o IoT.`,
};

/**
 * SDD-L12-T8 (decision D5, revised 2026-08-03). These eight are the header's **status items**, and
 * they render as icons on the right, the way a macOS menu bar does: text menus on the left, icons on
 * the right, clock last.
 *
 * T2 briefly deleted the five artifact entries to make the header fit. That bought the space but
 * lost the shelf, and the shelf is part of what the design is *for* — so the space comes from the
 * icons instead. Eight text labels cost 358 px; eight icons cost about a fifth of that.
 *
 * `shed` is the shedding step: the class `shedN` hides the item below the breakpoint derived for it
 * in `header.module.css`. The three profile icons are `shed6` (they survive down to 769 px); the five
 * artifact icons are `shed5` (they go below 1180 px), because a window-centred countdown and an
 * 867 px right zone cannot both fit before then. The numbers are measured, not chosen.
 *
 * The icon itself lives in the Header component, not here — this file stays data, no React.
 */
export const socialLinks = [
    {
        href: profiles.linkedin,
        title: 'Linkedin profile',
        name: 'Linkedin',
        testId: 'linkedin-link',
        shed: 6,
    },
    {
        href: profiles.github,
        title: 'Github profile',
        name: 'Github',
        testId: 'github-link',
        shed: 6,
    },
    {
        href: profiles.reddit,
        title: 'Reddit profile',
        name: 'Reddit',
        testId: 'reddit-link',
        shed: 6,
    },
    {
        href: 'https://storybook.xabierlameiro.com',
        title: 'Storybook',
        name: 'Storybook',
        testId: 'storybook-link',
        shed: 5,
    },
    {
        href: 'https://docs.xabierlameiro.com',
        title: 'Docs',
        name: 'Docs',
        testId: 'docs-link',
        shed: 5,
    },
    {
        href: 'https://coverage.xabierlameiro.com',
        title: 'Coverage',
        name: 'Coverage',
        testId: 'coverage-link',
        shed: 5,
    },
    {
        href: 'https://e2e.xabierlameiro.com',
        title: 'e2e',
        name: 'e2e',
        testId: 'e2e-link',
        shed: 5,
    },
    {
        href: 'https://performance.xabierlameiro.com',
        title: 'Lighthouse',
        name: 'Lighthouse',
        testId: 'lighthouse-link',
        shed: 5,
    },
];

export const translateRoute = (pathname: string, f: IntlShape['formatMessage']) => {
    let route = '';
    switch (pathname) {
        case '/':
            route = f({ id: 'home.breadcrumb' });
            break;
        case '/blog/[category]/[slug]':
            route = f({ id: 'blog.breadcrumb' });
            break;
        case '/legal/[slug]':
            route = f({ id: 'legal.breadcrumb' });
            break;
        case '/comments':
            route = f({ id: 'comments.breadcrumb' });
            break;
        case '/settings':
            route = f({ id: 'settings.breadcrumb' });
            break;
        case '/bitcoin':
            route = f({ id: 'bitcoin.breadcrumb' });
            break;
        case '/next-leak':
            route = f({ id: 'nextLeak.breadcrumb' });
            break;
    }
    return route;
};
