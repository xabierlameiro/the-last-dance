/** @jest-environment node */
const runReport = jest.fn();

jest.mock('@google-analytics/data', () => ({
    BetaAnalyticsDataClient: jest.fn().mockImplementation(() => ({ runReport })),
}));

import { readAnalytics, readPostViews } from '@/services/analytics';

const CREDENTIALS = { email: 'test@example.com', key: 'key', projectId: 'project' };
const value = (text: string | null) => ({ value: text });

beforeEach(() => runReport.mockReset());

describe('readAnalytics', () => {
    it('gives the totals as numbers', async () => {
        runReport.mockResolvedValue([{ rows: [{ metricValues: [value('120'), value('45')] }] }]);

        expect(await readAnalytics(CREDENTIALS)).toEqual({ pageViews: 120, newUsers: 45 });
    });

    // Google can leave a value out instead of sending "0".
    it('counts zero for a value that is missing or is not a number', async () => {
        runReport.mockResolvedValue([{ rows: [{ metricValues: [value(null), value('n/a')] }] }]);

        expect(await readAnalytics(CREDENTIALS)).toEqual({ pageViews: 0, newUsers: 0 });
    });

    it('fails without totals', async () => {
        runReport.mockResolvedValue([{ rows: [] }]);

        await expect(readAnalytics(CREDENTIALS)).rejects.toThrow('no totals');
    });
});

describe('readPostViews', () => {
    it('gives the views of each post by its path, from one report', async () => {
        runReport.mockResolvedValue([
            {
                rows: [
                    { dimensionValues: [value('/blog/react/hooks')], metricValues: [value('7')] },
                    { dimensionValues: [value('/es/blog/react/hooks')], metricValues: [value('3')] },
                ],
            },
        ]);

        expect(await readPostViews(CREDENTIALS)).toEqual({ '/blog/react/hooks': 7, '/es/blog/react/hooks': 3 });
        expect(runReport).toHaveBeenCalledTimes(1);
    });

    it('fails without posts, so that the counter does not show a zero', async () => {
        runReport.mockResolvedValue([{}]);

        await expect(readPostViews(CREDENTIALS)).rejects.toThrow('no posts');
    });
});
