import LanguageLinks from '..';
import { render, screen } from '@/test';

describe('LanguageLinks', () => {
    it.each([
        ['English', '/'],
        ['Español', '/es'],
        ['Galego', '/gl'],
    ])('should link to the home in %s', (name, href) => {
        render(<LanguageLinks />);

        expect(screen.getByRole('link', { name })).toHaveAttribute('href', href);
    });

    it('should mark only the language of the page', () => {
        render(<LanguageLinks />);

        expect(screen.getAllByRole('link', { current: 'page' })).toHaveLength(1);
        expect(screen.getByRole('link', { name: 'English' })).toHaveAttribute('aria-current', 'page');
    });
});
