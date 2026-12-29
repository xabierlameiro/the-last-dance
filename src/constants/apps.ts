export type WindowSize = 'regular' | 'editor' | 'large' | 'wide' | 'document';

type App = {
    /** As `useRoute` gives it. */
    route: string;
    /** The message with the name of the app. */
    nameId: string;
    size: WindowSize;
    zoomable?: true;
};

/** Every app of the desktop. The id is also the name of its slot, except for `error`, which has none. */
export const apps = {
    home: { route: '/', nameId: 'home.breadcrumb', size: 'editor' },
    blog: { route: '/blog/[category]/[slug]', nameId: 'blog.breadcrumb', size: 'document', zoomable: true },
    terminal: { route: '/comments', nameId: 'comments.breadcrumb', size: 'regular' },
    bitcoin: { route: '/bitcoin', nameId: 'bitcoin.breadcrumb', size: 'wide', zoomable: true },
    legal: { route: '/legal/[slug]', nameId: 'legal.breadcrumb', size: 'large', zoomable: true },
    settings: { route: '/settings', nameId: 'settings.breadcrumb', size: 'regular' },
    survey: { route: '/survey', nameId: 'survey.breadcrumb', size: 'regular' },
    nextLeak: { route: '/next-leak', nameId: 'nextLeak.breadcrumb', size: 'large', zoomable: true },
    nextCoverage: { route: '/next-coverage', nameId: 'nextCoverage.breadcrumb', size: 'large', zoomable: true },
    dotenvCodegen: { route: '/dotenv-codegen', nameId: 'dotenvCodegen.breadcrumb', size: 'large', zoomable: true },
    error: { route: '/404', nameId: 'error.breadcrumb', size: 'regular' },
} as const satisfies Record<string, App>;

export type AppId = keyof typeof apps;

const ids = Object.keys(apps) as AppId[];
const sectionOf = (path: string) => path.split('/')[1];

/** Undefined for a URL that is no app: `/blog` and `/blog/<category>` while they redirect. */
export const appOf = (route: string): AppId | undefined =>
    route === '/500' ? 'error' : ids.find((id) => apps[id].route === route);

/** The app that a link of the Dock opens, by the first part of its path: `/blog` gives `blog`. */
export const appOfLink = (href: string): AppId | undefined =>
    ids.find((id) => sectionOf(apps[id].route) === sectionOf(href));
