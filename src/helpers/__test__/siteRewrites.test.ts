import { siteRewrites } from '../siteRewrites';
import { getAllPosts } from '../fileReader';

const { beforeFiles, fallback } = siteRewrites('data/blog', 'data/legal');
const sources = beforeFiles.map(({ source }) => source);

describe('siteRewrites', () => {
    it('lists every post, encoded', () => {
        const listed = sources.join('|');
        for (const { meta } of getAllPosts()) expect(listed).toContain(encodeURIComponent(meta.slug));
        expect(listed).not.toMatch(/[^\u0020-\u007E]/);
    });

    // Amplify refuses the deployment, and nothing before it does.
    it('writes no rule that Amplify would find too long', () => {
        expect(Math.max(...sources.map(({ length }) => length))).toBeLessThan(800);
    });

    // The matcher takes `/ES` for `/es`, and the pages only know the second.
    it('never copies the language from the URL', () => {
        for (const { destination } of [...beforeFiles, ...fallback]) expect(destination).not.toContain(':lang');
    });

    it('hides the internal paths before anything else', () => {
        const [{ source = '' } = {}] = beforeFiles;
        const closed = new RegExp(`^${source.replace(/:path/, '')}$`);

        ['/site/es', '/site/en/settings', '/site/fr', '/site/fr/not-found-page'].forEach((path) =>
            expect(path).toMatch(closed),
        );
        ['/site/es/not-found-page', '/site/gl/server-error'].forEach((path) => expect(path).not.toMatch(closed));
    });

    it('answers with the 404 of the language, and in English without one', () => {
        expect(fallback.map(({ destination }) => destination)).toEqual(
            ['en', 'es', 'gl', 'en'].map((lang) => `/error-page/404/${lang}`)
        );
    });
});
