import { INDEXABLE_PAGES } from '../../src/constants/pages.ts';
import { defaultLocale, locales } from '../../src/constants/site.ts';

/** The files each page is written in, the one to edit first at the front. */
export type PageFiles = Record<string, string[]>;

export type Commit = {
    sha: string;
    committedAt: string;
    subject: string;
    files: string[];
};

type PublishedCommit = Commit & {
    /** It changed something that more pages than the ones of `files` go through. */
    isShared: boolean;
};

type Post = { file: string; locale: string; category: string; slug: string };

const localeBase = (locale: string): string => (locale === defaultLocale ? '' : `/${locale}`);

/** Every page of the sitemap, by path and written like there. */
export const pageFiles = (posts: Post[], legalSlugs: string[]): PageFiles => {
    const inEveryLocale = (path: string, files: (locale: string) => string[]) =>
        locales.map((locale) => [localeBase(locale) + (path === '/' ? '' : path) || '/', files(locale)] as const);
    const messages = (locale: string) => `src/intl/messages/${locale}.ts`;

    return Object.fromEntries([
        ...INDEXABLE_PAGES.flatMap((page) =>
            inEveryLocale(page, (locale) =>
                page === '/'
                    ? [
                          messages(locale),
                          `data/home/desktop.${locale}.mdx`,
                          `data/home/mobile.${locale}.mdx`,
                          'src/views/home.tsx',
                      ]
                    : [messages(locale), `src/views${page}.tsx`],
            ),
        ),
        ...posts.map(
            ({ file, locale, category, slug }) =>
                [encodeURI(`${localeBase(locale)}/blog/${category.toLowerCase()}/${slug}`), [file]] as const,
        ),
        ...legalSlugs.flatMap((slug) => inEveryLocale(`/legal/${slug}`, () => [`data/legal/${slug}.mdx`])),
    ]);
};

const NOT_SERVED = /(?:(?:^|\/)__tests?__\/)|(?:\.(?:test|stories)\.[jt]sx?$)/;
/** Folders and files that end up on the site. A file of `data` that no page has now is a page that is gone. */
const SERVED =
    /^(?:(?:src|styles|data|public)\/|(?:next\.config\.ts|mdx\.plugins\.ts|mdx\.code-hike\.mjs|package-lock\.json|amplify\.jsonc)$|scripts\/(?:compile|generate)-)/;
/** Written by the build from the posts, whose own files already say what changed. */
const GENERATED = /^public\/(?:sitemap\.xml|feed[^/]*\.xml|llms[^/]*\.txt|(?:coverage|docs)\/.*)$/;
/** One file per language, with the text of every page: a change there does not say which one. */
const MESSAGES = 'src/intl/messages/';

/**
 * What each commit could have changed on the site, newest first. The ones that change nothing served are
 * left out: documents, tests, workflows and the release commits.
 */
export const publishedCommits = (commits: Commit[], pages: PageFiles): PublishedCommit[] => {
    const ofPages = new Set(
        Object.values(pages)
            .flat()
            .filter((file) => !file.startsWith(MESSAGES)),
    );

    return commits
        .filter(({ subject }) => !subject.startsWith('chore(release)'))
        .map((commit) => ({
            ...commit,
            files: commit.files.filter((file) => ofPages.has(file)),
            isShared: commit.files.some(
                (file) =>
                    SERVED.test(file) && ![NOT_SERVED, GENERATED].some((left) => left.test(file)) && !ofPages.has(file),
            ),
        }))
        .filter(({ files, isShared }) => files.length > 0 || isShared);
};

/** Reads `git log --name-only --format=%x00%H%x1f%cI%x1f%s`. */
export const readLog = (log: string): Commit[] =>
    log
        .split('\0')
        .slice(1)
        .map((entry) => {
            const [header = '', ...files] = entry.split('\n').filter(Boolean);
            const [sha = '', committedAt = '', subject = ''] = header.split('\x1f');
            return { sha, committedAt, subject, files };
        });
