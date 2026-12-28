import type { Series } from '../../../types/bitcoin';
import { rangesOf, scaleOf, stretches, within } from '../series';

/** `count` days that end on 30 December. */
const daily = (count: number, value: (index: number) => number | null = (index) => index): Series =>
    Array.from({ length: count }, (_, index) => [
        new Date(Date.UTC(2026, 11, 31 - count + index)).toISOString().slice(0, 10),
        value(index),
    ]);

describe('the series of a chart', () => {
    it('keeps the days of a range by date and not by count', () => {
        const weekly: Series = [
            ['2026-12-01', 1],
            ['2026-12-24', 2],
            ['2026-12-30', 3],
        ];
        expect(within(weekly, '1W')).toEqual(weekly.slice(1));
        expect(within([], '1W')).toEqual([]);
    });

    it('offers only the ranges it has history for', () => {
        const wanted = ['1W', '1M', '3M', '1Y'] as const;
        expect(rangesOf(daily(85), wanted)).toEqual(['1W', '1M', '3M']);
        expect(rangesOf(daily(60), wanted)).toEqual(['1W', '1M']);
        expect(rangesOf([], wanted)).toEqual([]);
    });

    it('breaks the line where a day has no value', () => {
        expect(stretches(daily(5, (index) => (index === 2 ? null : index)))).toEqual([
            [
                { index: 0, value: 0 },
                { index: 1, value: 1 },
            ],
            [
                { index: 3, value: 3 },
                { index: 4, value: 4 },
            ],
        ]);
    });
});

describe('the scale of a chart', () => {
    it.each([
        [90_000, 104_000],
        [-3000, 2500],
        [0.7, 1.9],
        [98.1, 98.9],
        [5, 5],
        [0, 0],
    ])('has round numbers inside the values from %d to %d', (low, high) => {
        const { min, max, ticks } = scaleOf(
            [
                ['2026-12-01', low],
                ['2026-12-02', high],
            ],
            false,
        );
        expect(min).toBeLessThan(low);
        expect(max).toBeGreaterThan(high);
        expect(ticks.length).toBeGreaterThanOrEqual(3);
        expect(ticks.length).toBeLessThanOrEqual(8);
        ticks.forEach((tick) => {
            expect(tick).toBeGreaterThanOrEqual(min);
            expect(tick).toBeLessThanOrEqual(max);
        });
    });

    it('starts bars at zero', () => {
        const series: Series = [['2026-12-01', 5]];
        expect(scaleOf(series, true).min).toBeLessThan(0);
        expect(scaleOf(series, false).min).toBeGreaterThan(0);
    });
});
