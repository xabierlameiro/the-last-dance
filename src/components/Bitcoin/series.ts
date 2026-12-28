import type { Series } from '../../types/bitcoin';

/** Days of each range of the chart. */
export const RANGES = { '1W': 7, '1M': 30, '3M': 90, '6M': 182, '1Y': 365 } as const;
export type Range = keyof typeof RANGES;

const DAY_MS = 86_400_000;
const time = (day: string) => Date.parse(day);

export const within = (series: Series, range: Range): Series => {
    const last = series.at(-1);
    if (!last) return series;
    const from = time(last[0]) - RANGES[range] * DAY_MS;
    return series.filter(([day]) => time(day) >= from);
};

/** The ranges a series is long enough for. Nine tenths count: markets close and sources start late. */
export const rangesOf = (series: Series, wanted: readonly Range[]): Range[] => {
    const [first] = series;
    const last = series.at(-1);
    if (!first || !last) return [];
    const days = (time(last[0]) - time(first[0])) / DAY_MS;
    return wanted.filter((range) => days >= RANGES[range] * 0.9);
};

export const knownValues = (series: Series): number[] =>
    series.map(([, value]) => value).filter((value) => value !== null);

export type Scale = { min: number; max: number; ticks: number[] };

/** Room for the values and three round numbers or more inside it. Bars start at zero; lines do not. */
export const scaleOf = (series: Series, fromZero: boolean): Scale => {
    const values = knownValues(series);
    const low = Math.min(...values, ...(fromZero ? [0] : []));
    const high = Math.max(...values, ...(fromZero ? [0] : []));
    // A flat series still needs a height.
    const room = (high - low || Math.abs(high) || 1) * 0.06;
    const min = low - room;
    const max = high + room;

    const power = 10 ** Math.floor(Math.log10(max - min));
    const ticksEvery = (step: number) => {
        const first = Math.ceil(min / step);
        return Array.from({ length: Math.floor(max / step) - first + 1 }, (_, i) => (first + i) * step);
    };
    const ticks = [5, 2, 1, 0.5, 0.2].map((part) => ticksEvery(part * power)).find(({ length }) => length >= 3) ?? [];
    return { min, max, ticks };
};

/** Stretches of consecutive known days, so that a line breaks where a day has no value. */
export const stretches = (series: Series): Array<Array<{ index: number; value: number }>> => {
    const found: Array<Array<{ index: number; value: number }>> = [];
    series.forEach(([, value], index) => {
        if (value === null) return;
        if (index === 0 || series[index - 1]?.[1] === null) found.push([]);
        found.at(-1)?.push({ index, value });
    });
    return found;
};
