import fs from 'fs';
import path from 'path';
import { author, employer, jobTitle } from '@/constants/site';
import { fillHome } from '../homeText';

describe('fillHome', () => {
    it.each(['en', 'es', 'gl'])('fills every placeholder of the %s home', (locale) => {
        for (const layout of ['desktop', 'mobile']) {
            const mdx = fs.readFileSync(path.join(process.cwd(), `data/home/${layout}.${locale}.mdx`), 'utf8');
            const text = fillHome(mdx, locale);
            expect(text).toContain(`alt="${author}"`);
            expect(text).toContain(`${jobTitle} ${locale === 'en' ? 'at' : 'en'} ${employer.name}`);
            expect(text).not.toMatch(/\{\{\w+\}\}/);
        }
    });

    it('throws on an unknown key', () => {
        expect(() => fillHome('{{nobody}}', 'en')).toThrow('nobody');
    });
});
