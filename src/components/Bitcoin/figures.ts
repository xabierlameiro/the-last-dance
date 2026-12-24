import type { IntlShape } from 'react-intl';
import type { Reading } from '../../types/bitcoin';

export const NO_FIGURE = '—';

const SCALES = [
    { from: 1e12, id: 'bitcoin.amount.trillion' },
    { from: 1e9, id: 'bitcoin.amount.billion' },
    { from: 1e6, id: 'bitcoin.amount.million' },
] as const;

const DAY = { day: 'numeric', month: 'short', timeZone: 'UTC' } as const;

/** The figures of the window in the language of the page, with a real minus sign. */
export const createFigures = ({
    formatNumber,
    formatDate,
    formatMessage,
}: Pick<IntlShape, 'formatNumber' | 'formatDate' | 'formatMessage'>) => {
    const write = (value: number, digits: number, options: Parameters<IntlShape['formatNumber']>[1] = {}) =>
        String(
            formatNumber(value, {
                minimumFractionDigits: digits,
                maximumFractionDigits: digits,
                signDisplay: 'negative',
                ...options,
            }),
        ).replace('-', '−');

    const number = (value: number, digits = 0) => write(value, digits);
    const signed = (value: number, digits = 0) => write(value, digits, { signDisplay: 'exceptZero' });
    const day = (iso: string) => formatDate(new Date(iso), DAY);
    const dayAndYear = (iso: string) => formatDate(new Date(iso), { ...DAY, year: 'numeric' });

    /** `$5.73T`. By message and not by `Intl`, which has no Galician and would write it in German. */
    const amount = (value: number, sign: 'negative' | 'always' = 'negative') => {
        const size = Math.abs(value);
        const scale = SCALES.find(({ from }) => size >= from) ?? SCALES[2];
        const n = String(formatNumber(size / scale.from, { maximumSignificantDigits: 4 }));
        const positive = sign === 'always' ? '+' : '';
        return `${value < 0 ? '−' : positive}${formatMessage({ id: scale.id }, { n })}`;
    };

    return {
        number,
        signed,
        amount,
        day,
        dayAndYear,
        dollars: (value: number, digits = 0) =>
            write(value, digits, { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' }),
        /** Takes 5 for 5%. */
        percent: (value: number, digits = 2) => write(value / 100, digits, { style: 'percent' }),
        signedPercent: (value: number, digits = 2) =>
            write(value / 100, digits, { style: 'percent', signDisplay: 'exceptZero' }),
        coins: (value: number) => `${number(value)} BTC`,
        signedCoins: (value: number) => `${signed(value)} BTC`,
        /** A day, or a day and an hour when the source gives one. */
        moment: (iso: string) => (iso.includes('T') ? `${day(iso)}, ${iso.slice(11, 16)} UTC` : day(iso)),
    };
};

export type Figures = ReturnType<typeof createFigures>;

/** The figure, or a dash when there is none. */
export const show = (reading: Reading, write: (value: number) => string): string =>
    reading.status === 'unavailable' ? NO_FIGURE : write(reading.value);

export const valueOf = (reading: Reading): number | null => (reading.status === 'unavailable' ? null : reading.value);
