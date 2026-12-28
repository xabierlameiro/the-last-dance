/** @jest-environment node */
const runReport = jest.fn();

jest.mock('@google-analytics/data', () => ({
    BetaAnalyticsDataClient: jest.fn().mockImplementation(() => ({ runReport })),
}));

import { GET } from '../../app/api/analytics/route';
import { ask, cacheOf } from '../../__test__/apiRequest';

const rowsWith = (pageViews: string, newUsers: string) => [
    { rows: [{ metricValues: [{ value: pageViews }, { value: newUsers }] }] },
];

describe('/api/analytics', () => {
    beforeAll(() => {
        process.env.ANALYTICS_CLIENT_EMAIL = 'test@example.com';
        process.env.ANALYTICS_PRIVATE_KEY = 'key';
        process.env.ANALYTICS_PROJECT_ID = 'project';
    });

    beforeEach(() => {
        jest.spyOn(console, 'error').mockImplementation(() => undefined);
        runReport.mockReset();
    });

    it('returns site-wide totals when no slug is given', async () => {
        runReport.mockResolvedValue(rowsWith('120', '45'));

        const res = await ask(GET);

        expect(runReport.mock.calls[0][0]).not.toHaveProperty('dimensionFilter');
        expect(res.status).toBe(200);
        // SDD-L07: numbers, not strings. GA4 emits `"120"`; this route declared
        // `pageViews: string | number` and forwarded it, `types/api.ts` declared `number`, and the
        // hook's `as AnalyticsData` reconciled the two by erasing at compile time. `ViewCounter`
        // then rendered an unseparated `12345` while `CryptoPrice` beside it was formatted.
        expect(await res.json()).toEqual({ pageViews: 120, newUsers: 45 });
    });

    // GA can answer with an absent metric value rather than "0" — the counter must stay a number.
    it('substitutes zero for a metric value that is missing or unparseable', async () => {
        runReport.mockResolvedValue([{ rows: [{ metricValues: [{ value: null }, { value: 'n/a' }] }] }]);

        const res = await ask(GET);

        expect(await res.json()).toEqual({ pageViews: 0, newUsers: 0 });
    });

    it('filters the report by page path when a slug is given', async () => {
        runReport.mockResolvedValue(rowsWith('7', '3'));

        const res = await ask(GET, '/api/analytics?slug=/blog/react/hooks');

        expect(runReport.mock.calls[0][0].dimensionFilter).toEqual({
            filter: {
                fieldName: 'pagePath',
                stringFilter: { matchType: 'EXACT', value: '/blog/react/hooks' },
            },
        });
        expect(await res.json()).toEqual({ pageViews: 7, newUsers: 3 });
    });

    // Regression: a page with no views made GA return no rows, which used to surface
    // as a 500 and left the UI showing an error instead of a zero count.
    it('returns zeroed counters when a page has no views yet', async () => {
        runReport.mockResolvedValue([{ rows: [] }]);

        const res = await ask(GET, '/api/analytics?slug=/blog/react/brand-new-post');

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ pageViews: 0, newUsers: 0 });
    });

    it('still reports an error when the site-wide report comes back empty', async () => {
        runReport.mockResolvedValue([{ rows: [] }]);

        const res = await ask(GET);

        expect(res.status).toBe(500);
        expect(await res.json()).toEqual({ error: 'Internal server error' });
    });

    it('rejects slugs that attempt directory traversal', async () => {
        const res = await ask(GET, '/api/analytics?slug=../../etc/passwd');

        expect(res.status).toBe(400);
        expect(runReport).not.toHaveBeenCalled();
    });

    it('returns a generic error when the analytics client throws', async () => {
        runReport.mockRejectedValue(new Error('quota exceeded'));

        const res = await ask(GET);

        expect(res.status).toBe(500);
        expect(await res.json()).toEqual({ error: 'Internal server error' });
    });

    // Every uncached call spends a token from the GA4 Data API's daily per-property
    // quota, and one is spent per visitor rendering a counter.
    it('lets the edge cache a successful report', async () => {
        runReport.mockResolvedValue(rowsWith('120', '45'));

        const res = await ask(GET);

        expect(cacheOf(res)).toBe('public, s-maxage=3600, stale-while-revalidate=86400');
    });

    it('caches the zeroed counters of a page with no views', async () => {
        runReport.mockResolvedValue([{ rows: [] }]);

        const res = await ask(GET, '/api/analytics?slug=/blog/react/brand-new-post');

        expect(cacheOf(res)).toBe('public, s-maxage=3600, stale-while-revalidate=86400');
    });

    // Caching a failure would keep serving it for an hour after the cause is gone.
    // SDD-L02 made this explicit: the header used to be absent on the error path, and an absent
    // Cache-Control lets a CDN apply its own heuristic caching. `no-store` states the intent instead
    // of relying on the default.
    it('never caches a failure', async () => {
        runReport.mockRejectedValue(new Error('quota exceeded'));

        const res = await ask(GET);

        expect(cacheOf(res)).toBe('no-store');
    });
});
