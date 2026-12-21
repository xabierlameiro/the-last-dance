import fs from 'fs';
import path from 'path';
import { experience, type Period } from '@/constants/experience';
import { fillDurations, formatDuration, monthsIn } from '../experience';

const DECEMBER = new Date('2026-12-21T12:00:00Z');
const HOME = path.join(process.cwd(), 'data/home');
const homeFiles = fs.readdirSync(HOME).filter((file) => file.endsWith('.mdx'));

describe('experience data', () => {
    it.each(Object.entries<Period>(experience))('%s has valid months in order', (_key, { start, end }) => {
        const month = /^\d{4}-(0[1-9]|1[0-2])$/;
        expect(start).toMatch(month);
        if (end) {
            expect(end).toMatch(month);
            expect(end >= start).toBe(true);
        }
    });
});

describe('monthsIn', () => {
    it('counts the first and the last month', () => {
        expect(monthsIn({ start: '2016-03', end: '2016-06' })).toBe(4);
        expect(monthsIn({ start: '2026-12' }, DECEMBER)).toBe(1);
    });

    it('runs open periods up to the current month in UTC', () => {
        expect(monthsIn({ start: '2023-04' }, new Date('2026-12-31T23:59:59Z'))).toBe(45);
        expect(monthsIn({ start: '2023-04' }, new Date('2027-01-01T00:00:00Z'))).toBe(46);
    });

    it('ignores the current date for finished periods', () => {
        expect(monthsIn({ start: '2021-02', end: '2023-04' }, DECEMBER)).toBe(27);
    });
});

describe('formatDuration', () => {
    it.each([
        [45, '3.7 years', '3.7 años', '3.7 anos'],
        [24, '2 years', '2 años', '2 anos'],
        [12, '1 year', '1 año', '1 ano'],
        [4, '4 months', '4 meses', '4 meses'],
        [1, '1 month', '1 mes', '1 mes'],
    ])('writes %i months in each locale', (months, en, es, gl) => {
        expect(formatDuration(months, 'en')).toBe(en);
        expect(formatDuration(months, 'es')).toBe(es);
        expect(formatDuration(months, 'gl')).toBe(gl);
    });
});

describe('fillDurations', () => {
    const { EXPERIENCE_NOW } = process.env;

    afterEach(() => {
        if (EXPERIENCE_NOW === undefined) delete process.env.EXPERIENCE_NOW;
        else process.env.EXPERIENCE_NOW = EXPERIENCE_NOW;
    });

    it('replaces the entries and leaves other braces alone', () => {
        expect(fillDurations('Hiberus : {{hiberus}}; style={{ height: 1 }}', 'en', DECEMBER)).toBe(
            'Hiberus : 3.7 years; style={{ height: 1 }}',
        );
    });

    it('names the entry that has no dates', () => {
        expect(() => fillDurations('{{hiberis}}', 'en')).toThrow('hiberis');
    });

    it('uses the pinned date, and rejects one that is not a date', () => {
        process.env.EXPERIENCE_NOW = '2026-01-15T10:30:00.000Z';
        expect(fillDurations('{{hiberus}}', 'en')).toBe('2.8 years');
        process.env.EXPERIENCE_NOW = 'soon';
        expect(() => fillDurations('{{hiberus}}', 'en')).toThrow('EXPERIENCE_NOW');
    });

    it('finds the three locales of both layouts', () => {
        expect(homeFiles).toHaveLength(6);
    });

    it.each(homeFiles)('%s takes every dated entry from the data', (file) => {
        const source = fs.readFileSync(path.join(HOME, file), 'utf8');
        for (const key of Object.keys(experience)) expect(source).toContain(`{{${key}}}`);
        expect(fillDurations(source, file.split('.')[1] ?? '', DECEMBER)).not.toMatch(/\{\{\w/);
    });
});
