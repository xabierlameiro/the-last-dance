import 'server-only';
import { BetaAnalyticsDataClient } from '@google-analytics/data';
import type { AnalyticsData } from '../types/api';

const PROPERTY = 'properties/348472560';
/** Since the property started collecting, so the counters are totals of all time. */
const SINCE = '2023-01-01';

type Credentials = { email: string; key: string; projectId: string };

export const analyticsCredentials = (): Credentials | undefined => {
    const { ANALYTICS_CLIENT_EMAIL: email, ANALYTICS_PRIVATE_KEY: key, ANALYTICS_PROJECT_ID: projectId } = process.env;
    return email && key && projectId ? { email, key, projectId } : undefined;
};

let client: BetaAnalyticsDataClient | undefined;

/** One per process: each client opens a connection and asks Google for a token of its own. */
const getClient = ({ email, key, projectId }: Credentials) =>
    (client ??= new BetaAnalyticsDataClient({
        credentials: { client_email: email, private_key: key.replace(/\\n/g, '\n') },
        projectId,
    }));

/** Google sends every metric as text, and nothing when there is no value. */
const toCount = (value: string | null | undefined): number => {
    const count = Number(value);
    return Number.isFinite(count) ? count : 0;
};

/** The whole site. */
export const readAnalytics = async (credentials: Credentials): Promise<AnalyticsData> => {
    const [report] = await getClient(credentials).runReport({
        property: PROPERTY,
        dateRanges: [{ startDate: SINCE, endDate: 'today' }],
        metrics: [{ name: 'screenPageViews' }, { name: 'newUsers' }],
    });
    const [row] = report.rows ?? [];
    if (!row) throw new Error('Google Analytics gave no totals');

    const [pageViews, newUsers] = row.metricValues ?? [];
    return { pageViews: toCount(pageViews?.value), newUsers: toCount(newUsers?.value) };
};

/** Room for the posts in the three languages. The rest are addresses that no longer exist. */
const MAX_POSTS = 250;

/** The views of every post in one report: a request for each one started another server. */
export const readPostViews = async (credentials: Credentials): Promise<Record<string, number>> => {
    const [report] = await getClient(credentials).runReport({
        property: PROPERTY,
        dateRanges: [{ startDate: SINCE, endDate: 'today' }],
        dimensions: [{ name: 'pagePath' }],
        metrics: [{ name: 'screenPageViews' }],
        dimensionFilter: {
            filter: {
                fieldName: 'pagePath',
                stringFilter: { matchType: 'FULL_REGEXP', value: '(/[a-z]{2})?/blog/[^/]+/[^/]+' },
            },
        },
        orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }],
        limit: MAX_POSTS,
    });
    const rows = report.rows ?? [];
    if (!rows.length) throw new Error('Google Analytics gave no posts');

    return Object.fromEntries(
        rows.map(({ dimensionValues, metricValues }) => [
            dimensionValues?.[0]?.value ?? '',
            toCount(metricValues?.[0]?.value),
        ]),
    );
};
