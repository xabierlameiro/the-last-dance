import { getLatestPostPath } from '../fileReader';
import { translationsOf } from '../postPage';
import { rememberTranslations, translatedPost } from '../postTranslations';

describe('translationsOf', () => {
    it('gives the path of each translation, encoded', () => {
        const meta = {
            locale: 'en',
            category: 'React',
            alternate: [
                { lang: 'es', url: 'documentar' },
                { lang: 'gl', url: 'compoñentes' },
            ],
        };

        expect(translationsOf(meta)).toEqual({
            es: '/es/blog/react/documentar',
            gl: '/gl/blog/react/compo%C3%B1entes',
        });
    });

    it('gives the newest post of a language without translation', () => {
        expect(translationsOf({ locale: 'en', category: 'Nextjs', alternate: null })).toEqual({
            es: `/es${getLatestPostPath('es')}`,
            gl: `/gl${getLatestPostPath('gl')}`,
        });
    });
});

describe('translatedPost', () => {
    it('finds it by the slug, under any tag and with a query', () => {
        rememberTranslations('gl', 'compoñentes', { en: '/blog/react/components' });

        expect(translatedPost('gl', '/gl/blog/css/compo%C3%B1entes?tag=css#top', 'en')).toBe('/blog/react/components');
    });

    it('does not mix two languages that share the slug', () => {
        rememberTranslations('es', 'workflow', { en: '/blog/nextjs/from-es' });
        rememberTranslations('gl', 'workflow', { en: '/blog/nextjs/from-gl' });

        expect(translatedPost('es', '/es/blog/nextjs/workflow', 'en')).toBe('/blog/nextjs/from-es');
        expect(translatedPost('en', '/blog/nextjs/workflow', 'es')).toBeUndefined();
    });
});
