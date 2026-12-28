import { pageFiles, publishedCommits, readLog } from '../lib';

const pages = pageFiles(
    [
        { file: 'data/blog/npm/npm.en.mdx', locale: 'en', category: 'Error', slug: 'npm-token' },
        { file: 'data/blog/npm/npm.gl.mdx', locale: 'gl', category: 'Error', slug: 'español' },
    ],
    ['cookies-policy'],
);

const commit = (files: string[], subject = 'fix: something') => ({
    sha: 'a'.repeat(40),
    committedAt: '2026-12-01T10:00:00+01:00',
    subject,
    files,
});

describe('pageFiles', () => {
    it('gives a post its file, whatever the folder is called, by the path of the sitemap', () => {
        expect(pages['/blog/error/npm-token']).toEqual(['data/blog/npm/npm.en.mdx']);
        expect(pages['/gl/blog/error/espa%C3%B1ol']).toEqual(['data/blog/npm/npm.gl.mdx']);
    });

    it('gives the other pages the texts of their language first', () => {
        expect(pages['/']?.[0]).toBe('src/intl/messages/en.ts');
        expect(pages['/es']).toContain('data/home/desktop.es.mdx');
        expect(pages['/gl/next-leak']).toEqual(['src/intl/messages/gl.ts', 'src/views/next-leak.tsx']);
    });

    it('gives a legal document the same file in every language', () => {
        expect(pages['/legal/cookies-policy']).toEqual(['data/legal/cookies-policy.mdx']);
        expect(pages['/es/legal/cookies-policy']).toEqual(['data/legal/cookies-policy.mdx']);
    });
});

describe('publishedCommits', () => {
    const publish = (files: string[], subject?: string) => publishedCommits([commit(files, subject)], pages)[0];

    it('keeps only the files of a page', () => {
        expect(publish(['data/blog/npm/npm.en.mdx', 'README.md'])).toMatchObject({
            files: ['data/blog/npm/npm.en.mdx'],
            isShared: false,
        });
    });

    it.each([
        ['a component', 'src/components/SEO/index.tsx'],
        ['a dependency', 'package-lock.json'],
        ['a page that is gone', 'data/blog/old/old.en.mdx'],
        ['a file that is served as it is', 'public/robots.txt'],
        ['what writes the sitemap', 'scripts/generate-sitemap/lib.ts'],
        ['the texts of a language, which every page uses', 'src/intl/messages/en.ts'],
    ])('marks as shared %s', (_name, file) => {
        expect(publish([file])).toMatchObject({ files: [], isShared: true });
    });

    it('does not mark a post for the files that the build writes from it', () => {
        expect(publish(['data/blog/npm/npm.en.mdx', 'public/sitemap.xml', 'public/feed.gl.xml'])?.isShared).toBe(false);
    });

    it('does not mark the view of one page', () => {
        expect(publish(['src/views/next-leak.tsx'])?.isShared).toBe(false);
    });

    it.each(['docs/a.md', 'src/components/SEO/__test__/seo.test.tsx', '.github/workflows/deploy.yml'])(
        'leaves out what serves nothing: %s',
        (file) => {
            expect(publish([file])).toBeUndefined();
        },
    );

    it('leaves out the release commits', () => {
        expect(publish(['package-lock.json'], 'chore(release): 1.5.1 [skip ci]')).toBeUndefined();
    });
});

describe('readLog', () => {
    it('reads each commit with its files, and one that has none', () => {
        const log =
            '\0abc\x1f2026-12-01T10:00:00Z\x1ffix: one\n\na.ts\nb ñ.ts\n\0def\x1f2026-11-30T10:00:00Z\x1fmerge\n';
        expect(readLog(log)).toEqual([
            { sha: 'abc', committedAt: '2026-12-01T10:00:00Z', subject: 'fix: one', files: ['a.ts', 'b ñ.ts'] },
            { sha: 'def', committedAt: '2026-11-30T10:00:00Z', subject: 'merge', files: [] },
        ]);
    });

    it('is empty for an empty log', () => {
        expect(readLog('')).toEqual([]);
    });
});
