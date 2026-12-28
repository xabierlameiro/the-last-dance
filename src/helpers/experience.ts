import { defaultLocale } from '../constants/site.ts';
import { experience, type Period } from '../constants/experience.ts';

type Units = { year: [string, string]; month: [string, string] };

const ENGLISH: Units = { year: ['year', 'years'], month: ['month', 'months'] };

const UNITS: Record<string, Units> = {
    [defaultLocale]: ENGLISH,
    es: { year: ['año', 'años'], month: ['mes', 'meses'] },
    gl: { year: ['ano', 'anos'], month: ['mes', 'meses'] },
};

/** Months since year 0, so that two of them can be subtracted. */
const monthIndex = (month: string) => {
    const [year = NaN, monthOfYear = NaN] = month.split('-').map(Number);
    return year * 12 + monthOfYear;
};

/**
 * @description The instant open periods run up to. `EXPERIENCE_NOW` pins it for the visual suite,
 * which would otherwise see new figures every month.
 */
const currentDate = () => {
    const pinned = process.env.EXPERIENCE_NOW;
    const now = pinned ? new Date(pinned) : new Date();
    if (Number.isNaN(now.getTime())) throw new Error(`EXPERIENCE_NOW is not a date: ${pinned}`);
    return now;
};

/**
 * @description Months in a period, counting the first and the last, as LinkedIn does.
 *
 * @example
 *     monthsIn({ start: '2016-03', end: '2016-06' });
 *     returns 4
 */
export const monthsIn = ({ start, end }: Period, now: Date = currentDate()) =>
    monthIndex(end ?? now.toISOString().slice(0, 7)) - monthIndex(start) + 1;

/**
 * @description Years with one decimal, rounded down, or whole months under a year.
 *
 * @example
 *     formatDuration(45, 'en');
 *     returns '3.7 years'
 */
export const formatDuration = (months: number, locale: string) => {
    const { year, month } = UNITS[locale] ?? ENGLISH;
    if (months < 12) return `${months} ${month[months === 1 ? 0 : 1]}`;
    const years = Math.floor((months * 10) / 12) / 10;
    return `${years} ${year[years === 1 ? 0 : 1]}`;
};

/**
 * @description Replace each `{{key}}` with the duration of that entry. An unknown key throws, so a
 * typo stops the build instead of reaching the page.
 */
export const fillDurations = (source: string, locale: string, now: Date = currentDate()) => {
    const periods: Record<string, Period | undefined> = experience;
    return source.replace(/\{\{([^{}\s]+)\}\}/g, (_match, key: string) => {
        const period = periods[key];
        if (!period) throw new Error(`No dates for "${key}" in src/constants/experience.ts`);
        return formatDuration(monthsIn(period, now), locale);
    });
};
