import { createIntl } from 'react-intl';
import { messages } from '../../../intl/translations';
import { createFigures } from '../figures';

jest.mock('react-intl', () => jest.requireActual('react-intl'));

const figuresIn = (locale: 'en' | 'es') => createFigures(createIntl({ locale, messages: messages[locale] }));

const NBSP = '\u00a0';

describe('the figures of the Bitcoin window', () => {
    const { dollars, amount, percent, signedPercent, signedCoins, moment, number } = figuresIn('en');

    it('writes a real minus sign', () => {
        expect(signedPercent(-1.24)).toBe('−1.24%');
        expect(signedCoins(-2600.4)).toBe('−2,600 BTC');
        expect(dollars(-12)).toBe('−$12');
    });

    it('signs a rise and not a zero', () => {
        expect(signedPercent(4.87)).toBe('+4.87%');
        expect(signedPercent(0.001)).toBe('0.00%');
        expect(percent(4.87)).toBe('4.87%');
    });

    it.each([
        [5.7324e12, '$5.732T'],
        [1.115e10, '$11.15B'],
        [4.2e6, '$4.2M'],
        [1000, '$0.001M'],
    ])('writes %d as %s', (value, text) => {
        expect(amount(value)).toBe(text);
    });

    it('puts the sign of an amount before the currency', () => {
        expect(amount(-3e9)).toBe('−$3B');
        expect(amount(3e9, 'always')).toBe('+$3B');
    });

    it('writes the hour only when the source gives one', () => {
        expect(moment('2026-12-22')).toBe('Dec 22');
        expect(moment('2026-12-22T15:04:00Z')).toBe('Dec 22, 15:04 UTC');
    });

    it('follows the language of the page', () => {
        const es = figuresIn('es');
        expect(es.signedPercent(-1.24)).toBe(`−1,24${NBSP}%`);
        expect(es.amount(5.7324e12)).toBe('5,732 bill. $');
        expect(es.moment('2026-12-22')).toBe('22 dic');
        expect(number(1234.5, 1)).toBe('1,234.5');
    });
});
